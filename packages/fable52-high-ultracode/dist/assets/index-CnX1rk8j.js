(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=1e3,t=1001,n=1002,r=1003,i=1004,a=1005,o=1006,s=1007,c=1008,l=1009,u=1010,d=1011,f=1012,p=1013,m=1014,h=1015,g=1016,_=1017,v=1018,y=1020,b=35902,x=35899,S=1021,C=1022,w=1023,T=1026,E=1027,D=1028,O=1029,k=1030,A=1031,ee=1033,j=33776,M=33777,N=33778,te=33779,P=35840,ne=35841,F=35842,re=35843,ie=36196,ae=37492,oe=37496,se=37488,I=37489,ce=37490,le=37491,ue=37808,de=37809,fe=37810,pe=37811,me=37812,he=37813,ge=37814,_e=37815,ve=37816,ye=37817,be=37818,xe=37819,Se=37820,Ce=37821,we=36492,Te=36494,Ee=36495,De=36283,Oe=36284,ke=36285,Ae=36286,je=2300,Me=2301,L=2302,Ne=2303,Pe=2400,Fe=2401,R=2402,Ie=3200,Le=`srgb`,z=`srgb-linear`,B=`linear`,Re=`srgb`,ze=7680,Be=35044,Ve=35048,He=2e3;function Ue(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function We(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function Ge(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function Ke(){let e=Ge(`canvas`);return e.style.display=`block`,e}var qe={};function Je(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function Ye(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function V(...e){e=Ye(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function H(...e){e=Ye(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function Xe(...e){let t=e.join(` `);t in qe||(qe[t]=!0,V(...e))}function Ze(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var Qe={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},$e=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},et=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),tt=Math.PI/180,nt=180/Math.PI;function rt(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(et[e&255]+et[e>>8&255]+et[e>>16&255]+et[e>>24&255]+`-`+et[t&255]+et[t>>8&255]+`-`+et[t>>16&15|64]+et[t>>24&255]+`-`+et[n&63|128]+et[n>>8&255]+`-`+et[n>>16&255]+et[n>>24&255]+et[r&255]+et[r>>8&255]+et[r>>16&255]+et[r>>24&255]).toLowerCase()}function U(e,t,n){return Math.max(t,Math.min(n,e))}function it(e,t){return(e%t+t)%t}function at(e,t,n){return(1-n)*e+n*t}function ot(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function st(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function ct(e,t){if(t.constructor===Float32Array)return e;let n=st(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function lt(e,t){if(t.constructor===Float32Array)return e;let n=st(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var W=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=U(this.x,e.x,t.x),this.y=U(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=U(this.x,e,t),this.y=U(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(U(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(U(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},ut=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:V(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(U(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},G=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(ft.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(ft.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=U(this.x,e.x,t.x),this.y=U(this.y,e.y,t.y),this.z=U(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=U(this.x,e,t),this.y=U(this.y,e,t),this.z=U(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(U(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return dt.copy(this).projectOnVector(e),this.sub(dt)}reflect(e){return this.sub(dt.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(U(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},dt=new G,ft=new ut,K=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return Xe(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(pt.makeScale(e,t)),this}rotate(e){return Xe(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(pt.makeRotation(-e)),this}translate(e,t){return Xe(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(pt.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},pt=new K,mt=new K().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ht=new K().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function gt(){let e={enabled:!0,workingColorSpace:z,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=vt(e.r),e.g=vt(e.g),e.b=vt(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=yt(e.r),e.g=yt(e.g),e.b=yt(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?B:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[z]:{primaries:t,whitePoint:r,transfer:B,toXYZ:mt,fromXYZ:ht,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:Le},outputColorSpaceConfig:{drawingBufferColorSpace:Le}},[Le]:{primaries:t,whitePoint:r,transfer:Re,toXYZ:mt,fromXYZ:ht,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:Le}}}),e}var _t=gt();function vt(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function yt(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var bt,xt=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{bt===void 0&&(bt=Ge(`canvas`)),bt.width=e.width,bt.height=e.height;let t=bt.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=bt}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=Ge(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=vt(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(vt(t[e]/255)*255):t[e]=vt(t[e]);return{data:t,width:e.width,height:e.height}}return V(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},St=0,Ct=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:St++}),this.uuid=rt(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(wt(r[t].image)):e.push(wt(r[t]))}else e=wt(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function wt(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?xt.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(V(`Texture: Unable to serialize Texture.`),{})}var Tt=0,Et=new G,Dt=class r extends $e{constructor(e=r.DEFAULT_IMAGE,n=r.DEFAULT_MAPPING,i=t,a=t,s=o,u=c,d=w,f=l,p=r.DEFAULT_ANISOTROPY,m=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Tt++}),this.uuid=rt(),this.name=``,this.source=new Ct(e),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=i,this.wrapT=a,this.magFilter=s,this.minFilter=u,this.anisotropy=p,this.format=d,this.internalFormat=null,this.type=f,this.offset=new W(0,0),this.repeat=new W(1,1),this.center=new W(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new K,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=m,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Et).x}get height(){return this.source.getSize(Et).y}get depth(){return this.source.getSize(Et).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){V(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?V(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(r){if(this.mapping!==300)return r;if(r.applyMatrix3(this.matrix),r.x<0||r.x>1)switch(this.wrapS){case e:r.x-=Math.floor(r.x);break;case t:r.x=r.x<0?0:1;break;case n:Math.abs(Math.floor(r.x)%2)===1?r.x=Math.ceil(r.x)-r.x:r.x-=Math.floor(r.x)}if(r.y<0||r.y>1)switch(this.wrapT){case e:r.y-=Math.floor(r.y);break;case t:r.y=r.y<0?0:1;break;case n:Math.abs(Math.floor(r.y)%2)===1?r.y=Math.ceil(r.y)-r.y:r.y-=Math.floor(r.y)}return this.flipY&&(r.y=1-r.y),r}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Dt.DEFAULT_IMAGE=null,Dt.DEFAULT_MAPPING=300,Dt.DEFAULT_ANISOTROPY=1;var Ot=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=U(this.x,e.x,t.x),this.y=U(this.y,e.y,t.y),this.z=U(this.z,e.z,t.z),this.w=U(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=U(this.x,e,t),this.y=U(this.y,e,t),this.z=U(this.z,e,t),this.w=U(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(U(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},kt=class extends $e{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:o,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Ot(0,0,e,t),this.scissorTest=!1,this.viewport=new Ot(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new Dt({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:o,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new Ct(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},At=class extends kt{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},jt=class extends Dt{constructor(e=null,n=1,i=1,a=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:n,height:i,depth:a},this.magFilter=r,this.minFilter=r,this.wrapR=t,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},Mt=class extends Dt{constructor(e=null,n=1,i=1,a=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:n,height:i,depth:a},this.magFilter=r,this.minFilter=r,this.wrapR=t,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},Nt=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/Pt.setFromMatrixColumn(e,0).length(),i=1/Pt.setFromMatrixColumn(e,1).length(),a=1/Pt.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(It,e,Lt)}lookAt(e,t,n){let r=this.elements;return Bt.subVectors(e,t),Bt.lengthSq()===0&&(Bt.z=1),Bt.normalize(),Rt.crossVectors(n,Bt),Rt.lengthSq()===0&&(Math.abs(n.z)===1?Bt.x+=1e-4:Bt.z+=1e-4,Bt.normalize(),Rt.crossVectors(n,Bt)),Rt.normalize(),zt.crossVectors(Bt,Rt),r[0]=Rt.x,r[4]=zt.x,r[8]=Bt.x,r[1]=Rt.y,r[5]=zt.y,r[9]=Bt.y,r[2]=Rt.z,r[6]=zt.z,r[10]=Bt.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],ee=r[10],j=r[14],M=r[3],N=r[7],te=r[11],P=r[15];return i[0]=a*x+o*T+s*k+c*M,i[4]=a*S+o*E+s*A+c*N,i[8]=a*C+o*D+s*ee+c*te,i[12]=a*w+o*O+s*j+c*P,i[1]=l*x+u*T+d*k+f*M,i[5]=l*S+u*E+d*A+f*N,i[9]=l*C+u*D+d*ee+f*te,i[13]=l*w+u*O+d*j+f*P,i[2]=p*x+m*T+h*k+g*M,i[6]=p*S+m*E+h*A+g*N,i[10]=p*C+m*D+h*ee+g*te,i[14]=p*w+m*O+h*j+g*P,i[3]=_*x+v*T+y*k+b*M,i[7]=_*S+v*E+y*A+b*N,i[11]=_*C+v*D+y*ee+b*te,i[15]=_*w+v*O+y*j+b*P,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=Pt.set(r[0],r[1],r[2]).length(),o=Pt.set(r[4],r[5],r[6]).length(),s=Pt.set(r[8],r[9],r[10]).length();i<0&&(a=-a),Ft.copy(this);let c=1/a,l=1/o,u=1/s;return Ft.elements[0]*=c,Ft.elements[1]*=c,Ft.elements[2]*=c,Ft.elements[4]*=l,Ft.elements[5]*=l,Ft.elements[6]*=l,Ft.elements[8]*=u,Ft.elements[9]*=u,Ft.elements[10]*=u,t.setFromRotationMatrix(Ft),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=He,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=He,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Pt=new G,Ft=new Nt,It=new G(0,0,0),Lt=new G(1,1,1),Rt=new G,zt=new G,Bt=new G,Vt=new Nt,Ht=new ut,Ut=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(U(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-U(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(U(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-U(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(U(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-U(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:V(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Vt.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Vt,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Ht.setFromEuler(this),this.setFromQuaternion(Ht,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Ut.DEFAULT_ORDER=`XYZ`;var Wt=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},Gt=0,Kt=new G,qt=new ut,Jt=new Nt,Yt=new G,Xt=new G,Zt=new G,Qt=new ut,$t=new G(1,0,0),en=new G(0,1,0),tn=new G(0,0,1),nn={type:`added`},rn={type:`removed`},an={type:`childadded`,child:null},on={type:`childremoved`,child:null},sn=class e extends $e{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Gt++}),this.uuid=rt(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new G,n=new Ut,r=new ut,i=new G(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Nt},normalMatrix:{value:new K}}),this.matrix=new Nt,this.matrixWorld=new Nt,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Wt,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return qt.setFromAxisAngle(e,t),this.quaternion.multiply(qt),this}rotateOnWorldAxis(e,t){return qt.setFromAxisAngle(e,t),this.quaternion.premultiply(qt),this}rotateX(e){return this.rotateOnAxis($t,e)}rotateY(e){return this.rotateOnAxis(en,e)}rotateZ(e){return this.rotateOnAxis(tn,e)}translateOnAxis(e,t){return Kt.copy(e).applyQuaternion(this.quaternion),this.position.add(Kt.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis($t,e)}translateY(e){return this.translateOnAxis(en,e)}translateZ(e){return this.translateOnAxis(tn,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Jt.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Yt.copy(e):Yt.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),Xt.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Jt.lookAt(Xt,Yt,this.up):Jt.lookAt(Yt,Xt,this.up),this.quaternion.setFromRotationMatrix(Jt),r&&(Jt.extractRotation(r.matrixWorld),qt.setFromRotationMatrix(Jt),this.quaternion.premultiply(qt.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(H(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(nn),an.child=e,this.dispatchEvent(an),an.child=null):H(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(rn),on.child=e,this.dispatchEvent(on),on.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Jt.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Jt.multiply(e.parent.matrixWorld)),e.applyMatrix4(Jt),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(nn),an.child=e,this.dispatchEvent(an),an.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Xt,e,Zt),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Xt,Qt,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};sn.DEFAULT_UP=new G(0,1,0),sn.DEFAULT_MATRIX_AUTO_UPDATE=!0,sn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var cn=class extends sn{constructor(){super(),this.isGroup=!0,this.type=`Group`}},ln={type:`move`},un=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new cn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new cn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new G,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new G),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new cn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new G,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new G,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(ln)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new cn;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},dn={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},fn={h:0,s:0,l:0},pn={h:0,s:0,l:0};function mn(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var q=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Le){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,_t.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=_t.workingColorSpace){return this.r=e,this.g=t,this.b=n,_t.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=_t.workingColorSpace){if(e=it(e,1),t=U(t,0,1),n=U(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=mn(i,r,e+1/3),this.g=mn(i,r,e),this.b=mn(i,r,e-1/3)}return _t.colorSpaceToWorking(this,r),this}setStyle(e,t=Le){function n(t){t!==void 0&&parseFloat(t)<1&&V(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:V(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);V(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Le){let n=dn[e.toLowerCase()];return n===void 0?V(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=vt(e.r),this.g=vt(e.g),this.b=vt(e.b),this}copyLinearToSRGB(e){return this.r=yt(e.r),this.g=yt(e.g),this.b=yt(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Le){return _t.workingToColorSpace(hn.copy(this),e),Math.round(U(hn.r*255,0,255))*65536+Math.round(U(hn.g*255,0,255))*256+Math.round(U(hn.b*255,0,255))}getHexString(e=Le){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=_t.workingColorSpace){_t.workingToColorSpace(hn.copy(this),t);let n=hn.r,r=hn.g,i=hn.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=_t.workingColorSpace){return _t.workingToColorSpace(hn.copy(this),t),e.r=hn.r,e.g=hn.g,e.b=hn.b,e}getStyle(e=Le){_t.workingToColorSpace(hn.copy(this),e);let t=hn.r,n=hn.g,r=hn.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(fn),this.setHSL(fn.h+e,fn.s+t,fn.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(fn),e.getHSL(pn);let n=at(fn.h,pn.h,t),r=at(fn.s,pn.s,t),i=at(fn.l,pn.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},hn=new q;q.NAMES=dn;var gn=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new q(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},_n=class extends sn{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Ut,this.environmentIntensity=1,this.environmentRotation=new Ut,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},vn=new G,yn=new G,bn=new G,xn=new G,Sn=new G,Cn=new G,wn=new G,Tn=new G,En=new G,Dn=new G,On=new Ot,kn=new Ot,An=new Ot,jn=class e{constructor(e=new G,t=new G,n=new G){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),vn.subVectors(e,t),r.cross(vn);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){vn.subVectors(r,t),yn.subVectors(n,t),bn.subVectors(e,t);let a=vn.dot(vn),o=vn.dot(yn),s=vn.dot(bn),c=yn.dot(yn),l=yn.dot(bn),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,xn)!==null&&xn.x>=0&&xn.y>=0&&xn.x+xn.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,xn)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,xn.x),s.addScaledVector(a,xn.y),s.addScaledVector(o,xn.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return On.setScalar(0),kn.setScalar(0),An.setScalar(0),On.fromBufferAttribute(e,t),kn.fromBufferAttribute(e,n),An.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(On,i.x),a.addScaledVector(kn,i.y),a.addScaledVector(An,i.z),a}static isFrontFacing(e,t,n,r){return vn.subVectors(n,t),yn.subVectors(e,t),vn.cross(yn).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return vn.subVectors(this.c,this.b),yn.subVectors(this.a,this.b),vn.cross(yn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;Sn.subVectors(r,n),Cn.subVectors(i,n),Tn.subVectors(e,n);let s=Sn.dot(Tn),c=Cn.dot(Tn);if(s<=0&&c<=0)return t.copy(n);En.subVectors(e,r);let l=Sn.dot(En),u=Cn.dot(En);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(Sn,a);Dn.subVectors(e,i);let f=Sn.dot(Dn),p=Cn.dot(Dn);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(Cn,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return wn.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(wn,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(Sn,a).addScaledVector(Cn,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Mn=class{constructor(e=new G(1/0,1/0,1/0),t=new G(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Pn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Pn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Pn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,Pn):Pn.fromBufferAttribute(r,t),Pn.applyMatrix4(e.matrixWorld),this.expandByPoint(Pn);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),Fn.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),Fn.copy(e.boundingBox)),Fn.applyMatrix4(e.matrixWorld),this.union(Fn)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Pn),Pn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Hn),Un.subVectors(this.max,Hn),In.subVectors(e.a,Hn),Ln.subVectors(e.b,Hn),Rn.subVectors(e.c,Hn),zn.subVectors(Ln,In),Bn.subVectors(Rn,Ln),Vn.subVectors(In,Rn);let t=[0,-zn.z,zn.y,0,-Bn.z,Bn.y,0,-Vn.z,Vn.y,zn.z,0,-zn.x,Bn.z,0,-Bn.x,Vn.z,0,-Vn.x,-zn.y,zn.x,0,-Bn.y,Bn.x,0,-Vn.y,Vn.x,0];return!Kn(t,In,Ln,Rn,Un)||(t=[1,0,0,0,1,0,0,0,1],!Kn(t,In,Ln,Rn,Un))?!1:(Wn.crossVectors(zn,Bn),t=[Wn.x,Wn.y,Wn.z],Kn(t,In,Ln,Rn,Un))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Pn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Pn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(Nn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Nn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Nn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Nn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Nn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Nn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Nn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Nn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Nn)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Nn=[new G,new G,new G,new G,new G,new G,new G,new G],Pn=new G,Fn=new Mn,In=new G,Ln=new G,Rn=new G,zn=new G,Bn=new G,Vn=new G,Hn=new G,Un=new G,Wn=new G,Gn=new G;function Kn(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){Gn.fromArray(e,a);let o=i.x*Math.abs(Gn.x)+i.y*Math.abs(Gn.y)+i.z*Math.abs(Gn.z),s=t.dot(Gn),c=n.dot(Gn),l=r.dot(Gn);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var qn=new G,Jn=new W,Yn=0,Xn=class extends $e{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Yn++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=Be,this.updateRanges=[],this.gpuType=h,this.version=0,this._normalizationScale=e===void 0?void 0:st(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Jn.fromBufferAttribute(this,t),Jn.applyMatrix3(e),this.setXY(t,Jn.x,Jn.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)qn.fromBufferAttribute(this,t),qn.applyMatrix3(e),this.setXYZ(t,qn.x,qn.y,qn.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)qn.fromBufferAttribute(this,t),qn.applyMatrix4(e),this.setXYZ(t,qn.x,qn.y,qn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)qn.fromBufferAttribute(this,t),qn.applyNormalMatrix(e),this.setXYZ(t,qn.x,qn.y,qn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)qn.fromBufferAttribute(this,t),qn.transformDirection(e),this.setXYZ(t,qn.x,qn.y,qn.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?ct(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?lt(e,this.array):Math.round(e*t)}},Zn=class extends Xn{constructor(e,t,n){super(new Uint16Array(e),t,n)}},Qn=class extends Xn{constructor(e,t,n){super(new Uint32Array(e),t,n)}},$n=class extends Xn{constructor(e,t,n){super(new Float32Array(e),t,n)}},er=new Mn,tr=new G,nr=new G,rr=class{constructor(e=new G,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?er.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;tr.subVectors(e,this.center);let t=tr.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(tr,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(nr.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(tr.copy(e.center).add(nr)),this.expandByPoint(tr.copy(e.center).sub(nr))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},ir=0,ar=new Nt,or=new sn,sr=new G,cr=new Mn,lr=new Mn,ur=new G,dr=class e extends $e{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:ir++}),this.uuid=rt(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(Ue(e)?Qn:Zn)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new K().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return ar.makeRotationFromQuaternion(e),this.applyMatrix4(ar),this}rotateX(e){return ar.makeRotationX(e),this.applyMatrix4(ar),this}rotateY(e){return ar.makeRotationY(e),this.applyMatrix4(ar),this}rotateZ(e){return ar.makeRotationZ(e),this.applyMatrix4(ar),this}translate(e,t,n){return ar.makeTranslation(e,t,n),this.applyMatrix4(ar),this}scale(e,t,n){return ar.makeScale(e,t,n),this.applyMatrix4(ar),this}lookAt(e){return or.lookAt(e),or.updateMatrix(),this.applyMatrix4(or.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(sr).negate(),this.translate(sr.x,sr.y,sr.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new $n(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&V(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Mn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)H(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new G(-1/0,-1/0,-1/0),new G(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];cr.setFromBufferAttribute(n),this.morphTargetsRelative?(ur.addVectors(this.boundingBox.min,cr.min),this.boundingBox.expandByPoint(ur),ur.addVectors(this.boundingBox.max,cr.max),this.boundingBox.expandByPoint(ur)):(this.boundingBox.expandByPoint(cr.min),this.boundingBox.expandByPoint(cr.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&H(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new rr);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)H(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new G,1/0);else if(e){let n=this.boundingSphere.center;if(cr.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];lr.setFromBufferAttribute(n),this.morphTargetsRelative?(ur.addVectors(cr.min,lr.min),cr.expandByPoint(ur),ur.addVectors(cr.max,lr.max),cr.expandByPoint(ur)):(cr.expandByPoint(lr.min),cr.expandByPoint(lr.max))}cr.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)ur.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(ur));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)ur.fromBufferAttribute(a,t),o&&(sr.fromBufferAttribute(e,t),ur.add(sr)),r=Math.max(r,n.distanceToSquared(ur))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&H(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){H(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new Xn(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new G,s[e]=new G;let l=new G,u=new G,d=new G,f=new W,p=new W,m=new W,h=new G,g=new G;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new G,b=new G,x=new G,S=new G;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new Xn(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new G,i=new G,a=new G,o=new G,s=new G,c=new G,l=new G,u=new G;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)ur.fromBufferAttribute(e,t),ur.normalize(),e.setXYZ(t,ur.x,ur.y,ur.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new Xn(a,r,i)}if(this.index===null)return V(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},fr=new G,pr=new G,mr=new K,hr=class{constructor(e=new G(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=fr.subVectors(n,t).cross(pr.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(fr),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||mr.getNormalMatrix(e),r=this.coplanarPoint(fr).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},gr=0,_r=class extends $e{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:gr++}),this.uuid=rt(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new q(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ze,this.stencilZFail=ze,this.stencilZPass=ze,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){V(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?V(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new q().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new hr().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new W().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new W().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},vr=new G,yr=new G,br=new G,xr=new G,Sr=class{constructor(e=new G,t=new G(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,vr)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=vr.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(vr.copy(this.origin).addScaledVector(this.direction,t),vr.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){yr.copy(e).add(t).multiplyScalar(.5),br.copy(t).sub(e).normalize(),xr.copy(this.origin).sub(yr);let i=e.distanceTo(t)*.5,a=-this.direction.dot(br),o=xr.dot(this.direction),s=-xr.dot(br),c=xr.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(yr).addScaledVector(br,d),f}intersectSphere(e,t){if(e.radius<0)return null;vr.subVectors(e.center,this.origin);let n=vr.dot(this.direction),r=vr.dot(vr)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,vr)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,ee,j,M;if(y>=b&&y>=x?(w=s,D=u,A=p,M=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,ee=_,j=v):(S=l,C=c,T=f,E=d,O=h,k=m,ee=v,j=_)):b>=x?(w=c,D=d,A=m,M=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,ee=v,j=g):(S=s,C=l,T=u,E=f,O=p,k=h,ee=g,j=v)):(w=l,D=f,A=h,M=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,ee=g,j=_):(S=c,C=s,T=d,E=u,O=m,k=p,ee=_,j=g)),w===0)return null;let N=S/w,te=C/w,P=1/w,ne=T-N*D,F=E-te*D,re=O-N*A,ie=k-te*A,ae=ee-N*M,oe=j-te*M,se=ae*ie-oe*re,I=ne*oe-F*ae,ce=re*F-ie*ne;if(r){if(se<0||I<0||ce<0)return null}else if((se<0||I<0||ce<0)&&(se>0||I>0||ce>0))return null;let le=se+I+ce;if(le===0)return null;let ue=P*(se*D+I*A+ce*M);return(le>0?ue<0:ue>0)?null:this.at(ue/le,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Cr=class extends _r{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new q(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ut,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},wr=new Nt,Tr=new Sr,Er=new rr,Dr=new G,Or=new G,kr=new G,Ar=new G,jr=new G,Mr=new G,Nr=new G,Pr=new G,Fr=class extends sn{constructor(e=new dr,t=new Cr){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){Mr.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(jr.fromBufferAttribute(s,e),a?Mr.addScaledVector(jr,r):Mr.addScaledVector(jr.sub(t),r))}t.add(Mr)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Er.copy(n.boundingSphere),Er.applyMatrix4(i),Tr.copy(e.ray).recast(e.near),Er.containsPoint(Tr.origin)===!1&&(Tr.intersectSphere(Er,Dr)===null||Tr.origin.distanceToSquared(Dr)>(e.far-e.near)**2)||(wr.copy(i).invert(),Tr.copy(e.ray).applyMatrix4(wr),(n.boundingBox===null||Tr.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,Tr)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);r=Lr(this,p,e,n,c,l,u,a,d,f),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);r=Lr(this,a,e,n,c,l,u,i,s,f),r&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;r=Lr(this,p,e,n,c,l,u,a,s,d),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;r=Lr(this,a,e,n,c,l,u,i,o,d),r&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function Ir(e,t,n,r,i,a,o,s){let c;if(c=t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s),c===null)return null;Pr.copy(s),Pr.applyMatrix4(e.matrixWorld);let l=n.ray.origin.distanceTo(Pr);return l<n.near||l>n.far?null:{distance:l,point:Pr.clone(),object:e}}function Lr(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,Or),e.getVertexPosition(c,kr),e.getVertexPosition(l,Ar);let u=Ir(e,t,n,r,Or,kr,Ar,Nr);if(u){let e=new G;jn.getBarycoord(Nr,Or,kr,Ar,e),i&&(u.uv=jn.getInterpolatedAttribute(i,s,c,l,e,new W)),a&&(u.uv1=jn.getInterpolatedAttribute(a,s,c,l,e,new W)),o&&(u.normal=jn.getInterpolatedAttribute(o,s,c,l,e,new G),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new G,materialIndex:0};jn.getNormal(Or,kr,Ar,t.normal),u.face=t,u.barycoord=e}return u}var Rr=class extends Dt{constructor(e=null,t=1,n=1,i,a,o,s,c,l=r,u=r,d,f){super(null,o,s,c,l,u,i,a,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},zr=class extends Xn{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Br=new Nt,Vr=new Nt,Hr=[],Ur=new Mn,Wr=new Nt,Gr=new Fr,Kr=new rr,qr=class extends Fr{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new zr(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,Wr)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Mn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Br),Ur.copy(e.boundingBox).applyMatrix4(Br),this.boundingBox.union(Ur)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new rr),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Br),Kr.copy(e.boundingSphere).applyMatrix4(Br),this.boundingSphere.union(Kr)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(Gr.geometry=this.geometry,Gr.material=this.material,Gr.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Kr.copy(this.boundingSphere),Kr.applyMatrix4(n),e.ray.intersectsSphere(Kr)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,Br),Vr.multiplyMatrices(n,Br),Gr.matrixWorld=Vr,Gr.raycast(e,Hr);for(let e=0,n=Hr.length;e<n;e++){let n=Hr[e];n.instanceId=i,n.object=this,t.push(n)}Hr.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new zr(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new Rr(new Float32Array(r*this.count),r,this.count,D,h));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},Jr=new rr,Yr=new W(.5,.5),Xr=new G,Zr=class{constructor(e=new hr,t=new hr,n=new hr,r=new hr,i=new hr,a=new hr){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=He,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Jr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Jr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Jr)}intersectsSprite(e){return Jr.center.set(0,0,0),Jr.radius=.7071067811865476+Yr.distanceTo(e.center),Jr.applyMatrix4(e.matrixWorld),this.intersectsSphere(Jr)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(Xr.x=r.normal.x>0?e.max.x:e.min.x,Xr.y=r.normal.y>0?e.max.y:e.min.y,Xr.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Xr)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Qr=new Nt,$r=class e{constructor(){this.coordinateSystem=He,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];Qr.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new Zr),n[e].setFromProjectionMatrix(Qr,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Zr),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},ei=class extends Dt{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},ti=class extends Dt{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},ni=class extends Dt{constructor(e,t,n=m,i,a,o,s=r,c=r,l,u=T,d=1){if(u!==1026&&u!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:d},i,a,o,s,c,u,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Ct(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},ri=class extends ni{constructor(e,t=m,n=301,i,a,o=r,s=r,c,l=T){let u={width:e,height:e,depth:1},d=[u,u,u,u,u,u];super(e,e,t,n,i,a,o,s,c,l),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},ii=class extends Dt{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},ai=class e extends dr{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new $n(c,3)),this.setAttribute(`normal`,new $n(l,3)),this.setAttribute(`uv`,new $n(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new G;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},oi=class e extends dr{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;_(),a===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(l),this.setAttribute(`position`,new $n(u,3)),this.setAttribute(`normal`,new $n(d,3)),this.setAttribute(`uv`,new $n(f,2));function _(){let a=new G,_=new G,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v}function v(n){let i=p,a=new W,m=new G,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},si=class e extends dr{constructor(e=[],t=[],n=1,r=0){super(),this.type=`PolyhedronGeometry`,this.parameters={vertices:e,indices:t,radius:n,detail:r};let i=[],a=[];o(r),c(n),l(),this.setAttribute(`position`,new $n(i,3)),this.setAttribute(`normal`,new $n(i.slice(),3)),this.setAttribute(`uv`,new $n(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(e){let n=new G,r=new G,i=new G;for(let a=0;a<t.length;a+=3)f(t[a+0],n),f(t[a+1],r),f(t[a+2],i),s(n,r,i,e)}function s(e,t,n,r){let i=r+1,a=[];for(let r=0;r<=i;r++){a[r]=[];let o=e.clone().lerp(n,r/i),s=t.clone().lerp(n,r/i),c=i-r;for(let e=0;e<=c;e++)e===0&&r===i?a[r][e]=o:a[r][e]=o.clone().lerp(s,e/c)}for(let e=0;e<i;e++)for(let t=0;t<2*(i-e)-1;t++){let n=Math.floor(t/2);t%2==0?(d(a[e][n+1]),d(a[e+1][n]),d(a[e][n])):(d(a[e][n+1]),d(a[e+1][n+1]),d(a[e+1][n]))}}function c(e){let t=new G;for(let n=0;n<i.length;n+=3)t.x=i[n+0],t.y=i[n+1],t.z=i[n+2],t.normalize().multiplyScalar(e),i[n+0]=t.x,i[n+1]=t.y,i[n+2]=t.z}function l(){let e=new G;for(let t=0;t<i.length;t+=3){e.x=i[t+0],e.y=i[t+1],e.z=i[t+2];let n=h(e)/2/Math.PI+.5,r=g(e)/Math.PI+.5;a.push(n,1-r)}p(),u()}function u(){for(let e=0;e<a.length;e+=6){let t=a[e+0],n=a[e+2],r=a[e+4];Math.max(t,n,r)>.9&&Math.min(t,n,r)<.1&&(t<.2&&(a[e+0]+=1),n<.2&&(a[e+2]+=1),r<.2&&(a[e+4]+=1))}}function d(e){i.push(e.x,e.y,e.z)}function f(t,n){let r=t*3;n.x=e[r+0],n.y=e[r+1],n.z=e[r+2]}function p(){let e=new G,t=new G,n=new G,r=new G,o=new W,s=new W,c=new W;for(let l=0,u=0;l<i.length;l+=9,u+=6){e.set(i[l+0],i[l+1],i[l+2]),t.set(i[l+3],i[l+4],i[l+5]),n.set(i[l+6],i[l+7],i[l+8]),o.set(a[u+0],a[u+1]),s.set(a[u+2],a[u+3]),c.set(a[u+4],a[u+5]),r.copy(e).add(t).add(n).divideScalar(3);let d=h(r);m(o,u+0,e,d),m(s,u+2,t,d),m(c,u+4,n,d)}}function m(e,t,n,r){r<0&&e.x===1&&(a[t]=e.x-1),n.x===0&&n.z===0&&(a[t]=r/2/Math.PI+.5)}function h(e){return Math.atan2(e.z,-e.x)}function g(e){return Math.atan2(-e.y,Math.sqrt(e.x*e.x+e.z*e.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.vertices,t.indices,t.radius,t.detail)}},ci=class e extends si{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,r=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1];super(r,[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type=`IcosahedronGeometry`,this.parameters={radius:e,detail:t}}static fromJSON(t){return new e(t.radius,t.detail)}},li=class e extends dr{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new $n(p,3)),this.setAttribute(`normal`,new $n(m,3)),this.setAttribute(`uv`,new $n(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}};function ui(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(fi(i))i.isRenderTargetTexture?(V(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(fi(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function di(e){let t={};for(let n=0;n<e.length;n++){let r=ui(e[n]);for(let e in r)t[e]=r[e]}return t}function fi(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function pi(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function mi(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:_t.workingColorSpace}var hi={clone:ui,merge:di},gi=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,_i=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,vi=class extends _r{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=gi,this.fragmentShader=_i,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=ui(e.uniforms),this.uniformsGroups=pi(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new q().setHex(r.value);break;case`v2`:this.uniforms[n].value=new W().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new G().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new Ot().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new K().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new Nt().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},yi=class extends vi{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},bi=class extends _r{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new q(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new W(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ut,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},xi=class extends _r{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=Ie,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Si=class extends _r{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function Ci(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function wi(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var Ti=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},Ei=class extends Ti{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Pe,endingEnd:Pe}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case Fe:i=e,o=2*t-n;break;case R:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case Fe:a=e,s=2*n-t;break;case R:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},Di=class extends Ti{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},Oi=class extends Ti{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},ki=class extends Ti{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=Mi(n,t,g,y,r);i[p]=Ai(x,o,_,b,m)}return i}};function Ai(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function ji(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function Mi(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=Ai(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=ji(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var Ni=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=Ci(t,this.TimeBufferType),this.values=Ci(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Ci(e.times,Array),values:Ci(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),wi(e.settings)&&(n.settings={inTangents:Ci(e.settings.inTangents,Array),outTangents:Ci(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Oi(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Di(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Ei(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new ki(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case je:t=this.InterpolantFactoryMethodDiscrete;break;case Me:t=this.InterpolantFactoryMethodLinear;break;case L:t=this.InterpolantFactoryMethodSmooth;break;case Ne:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return V(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return je;case this.InterpolantFactoryMethodLinear:return Me;case this.InterpolantFactoryMethodSmooth:return L;case this.InterpolantFactoryMethodBezier:return Ne}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;wi(this.settings)&&(Pi(this.settings.inTangents,e),Pi(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;wi(this.settings)&&(Fi(this.settings.inTangents,e),Fi(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(H(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(H(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){H(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){H(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&We(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){H(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===L,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,wi(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function Pi(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function Fi(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}Ni.prototype.ValueTypeName=``,Ni.prototype.TimeBufferType=Float32Array,Ni.prototype.ValueBufferType=Float32Array,Ni.prototype.DefaultInterpolation=Me;var Ii=class extends Ni{constructor(e,t,n){super(e,t,n)}};Ii.prototype.ValueTypeName=`bool`,Ii.prototype.ValueBufferType=Array,Ii.prototype.DefaultInterpolation=je,Ii.prototype.InterpolantFactoryMethodLinear=void 0,Ii.prototype.InterpolantFactoryMethodSmooth=void 0;var Li=class extends Ni{constructor(e,t,n,r){super(e,t,n,r)}};Li.prototype.ValueTypeName=`color`;var Ri=class extends Ni{constructor(e,t,n,r){super(e,t,n,r)}};Ri.prototype.ValueTypeName=`number`;var zi=class extends Ti{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)ut.slerpFlat(i,0,a,c-o,a,c,s);return i}},Bi=class extends Ni{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new zi(this.times,this.values,this.getValueSize(),e)}};Bi.prototype.ValueTypeName=`quaternion`,Bi.prototype.InterpolantFactoryMethodSmooth=void 0;var Vi=class extends Ni{constructor(e,t,n){super(e,t,n)}};Vi.prototype.ValueTypeName=`string`,Vi.prototype.ValueBufferType=Array,Vi.prototype.DefaultInterpolation=je,Vi.prototype.InterpolantFactoryMethodLinear=void 0,Vi.prototype.InterpolantFactoryMethodSmooth=void 0;var Hi=class extends Ni{constructor(e,t,n,r){super(e,t,n,r)}};Hi.prototype.ValueTypeName=`vector`;var Ui=class extends sn{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new q(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Wi=class extends Ui{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(sn.DEFAULT_UP),this.updateMatrix(),this.groundColor=new q(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Gi=new Nt,Ki=new G,qi=new G,Ji=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new W(512,512),this.mapType=l,this.map=null,this.mapPass=null,this.matrix=new Nt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Zr,this._frameExtents=new W(1,1),this._viewportCount=1,this._viewports=[new Ot(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Ki.setFromMatrixPosition(e.matrixWorld),t.position.copy(Ki),qi.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(qi),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){Gi.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Gi,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Gi)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Yi=new G,Xi=new ut,Zi=new G,Qi=class extends sn{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new Nt,this.projectionMatrix=new Nt,this.projectionMatrixInverse=new Nt,this.coordinateSystem=He,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Yi,Xi,Zi),Zi.x===1&&Zi.y===1&&Zi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Yi,Xi,Zi.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Yi,Xi,Zi),Zi.x===1&&Zi.y===1&&Zi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Yi,Xi,Zi.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},$i=new G,ea=new W,ta=new W,na=class extends Qi{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=nt*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(tt*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return nt*2*Math.atan(Math.tan(tt*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){$i.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set($i.x,$i.y).multiplyScalar(-e/$i.z),$i.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set($i.x,$i.y).multiplyScalar(-e/$i.z)}getViewSize(e,t){return this.getViewBounds(e,ea,ta),t.subVectors(ta,ea)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(tt*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},ra=class extends Qi{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},ia=class extends Ji{constructor(){super(new ra(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},aa=class extends Ui{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(sn.DEFAULT_UP),this.updateMatrix(),this.target=new sn,this.shadow=new ia}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},oa=-90,sa=1,ca=class extends sn{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new na(oa,sa,e,t);r.layers=this.layers,this.add(r);let i=new na(oa,sa,e,t);i.layers=this.layers,this.add(i);let a=new na(oa,sa,e,t);a.layers=this.layers,this.add(a);let o=new na(oa,sa,e,t);o.layers=this.layers,this.add(o);let s=new na(oa,sa,e,t);s.layers=this.layers,this.add(s);let c=new na(oa,sa,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},la=class extends na{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},ua=`\\[\\]\\.:\\/`,da=RegExp(`[\\[\\]\\.:\\/]`,`g`),fa=`[^\\[\\]\\.:\\/]`,pa=`[^`+ua.replace(`\\.`,``)+`]`,ma=`((?:WC+[\\/:])*)`.replace(`WC`,fa),ha=`(WCOD+)?`.replace(`WCOD`,pa),ga=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,fa),_a=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,fa),va=RegExp(`^`+ma+ha+ga+_a+`$`),ya=[`material`,`materials`,`bones`,`map`],ba=class{constructor(e,t,n){let r=n||xa.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},xa=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(da,``)}static parseTrackName(e){let t=va.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);ya.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){V(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){H(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){H(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){H(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){H(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){H(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){H(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){H(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){H(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){H(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){H(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};xa.Composite=ba,xa.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},xa.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},xa.prototype.GetterByBindingType=[xa.prototype._getValue_direct,xa.prototype._getValue_array,xa.prototype._getValue_arrayElement,xa.prototype._getValue_toArray],xa.prototype.SetterByBindingTypeAndVersioning=[[xa.prototype._setValue_direct,xa.prototype._setValue_direct_setNeedsUpdate,xa.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[xa.prototype._setValue_array,xa.prototype._setValue_array_setNeedsUpdate,xa.prototype._setValue_array_setMatrixWorldNeedsUpdate],[xa.prototype._setValue_arrayElement,xa.prototype._setValue_arrayElement_setNeedsUpdate,xa.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[xa.prototype._setValue_fromArray,xa.prototype._setValue_fromArray_setNeedsUpdate,xa.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};function Sa(e,t,n,r){let i=Ca(r);switch(n){case S:return e*t;case D:case O:return e*t/i.components*i.byteLength;case k:case A:return e*t*2/i.components*i.byteLength;case C:return e*t*3/i.components*i.byteLength;case w:case ee:return e*t*4/i.components*i.byteLength;case j:case M:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case N:case te:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case ne:case re:return Math.max(e,16)*Math.max(t,8)/4;case P:case F:return Math.max(e,8)*Math.max(t,8)/2;case ie:case ae:case se:case I:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case oe:case ce:case le:case ue:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case de:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case fe:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case pe:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case me:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case he:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case ge:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case _e:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case ve:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case ye:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case be:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case xe:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Se:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Ce:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case we:case Te:case Ee:return Math.ceil(e/4)*Math.ceil(t/4)*16;case De:case Oe:return Math.ceil(e/4)*Math.ceil(t/4)*8;case ke:case Ae:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function Ca(e){switch(e){case l:case u:return{byteLength:1,components:1};case f:case d:case g:return{byteLength:2,components:1};case _:case v:return{byteLength:2,components:4};case m:case p:case h:return{byteLength:4,components:1};case b:case x:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?V(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);function wa(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function Ta(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var J={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},Y={common:{diffuse:{value:new q(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new K},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new K}},envmap:{envMap:{value:null},envMapRotation:{value:new K},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new K}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new K}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new K},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new K},normalScale:{value:new W(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new K},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new K}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new K}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new K}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new q(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new q(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0},uvTransform:{value:new K}},sprite:{diffuse:{value:new q(0xffffff)},opacity:{value:1},center:{value:new W(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new K},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0}}},Ea={basic:{uniforms:di([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.fog]),vertexShader:J.meshbasic_vert,fragmentShader:J.meshbasic_frag},lambert:{uniforms:di([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new q(0)},envMapIntensity:{value:1}}]),vertexShader:J.meshlambert_vert,fragmentShader:J.meshlambert_frag},phong:{uniforms:di([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new q(0)},specular:{value:new q(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:J.meshphong_vert,fragmentShader:J.meshphong_frag},standard:{uniforms:di([Y.common,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.roughnessmap,Y.metalnessmap,Y.fog,Y.lights,{emissive:{value:new q(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag},toon:{uniforms:di([Y.common,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.gradientmap,Y.fog,Y.lights,{emissive:{value:new q(0)}}]),vertexShader:J.meshtoon_vert,fragmentShader:J.meshtoon_frag},matcap:{uniforms:di([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,{matcap:{value:null}}]),vertexShader:J.meshmatcap_vert,fragmentShader:J.meshmatcap_frag},points:{uniforms:di([Y.points,Y.fog]),vertexShader:J.points_vert,fragmentShader:J.points_frag},dashed:{uniforms:di([Y.common,Y.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:J.linedashed_vert,fragmentShader:J.linedashed_frag},depth:{uniforms:di([Y.common,Y.displacementmap]),vertexShader:J.depth_vert,fragmentShader:J.depth_frag},normal:{uniforms:di([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,{opacity:{value:1}}]),vertexShader:J.meshnormal_vert,fragmentShader:J.meshnormal_frag},sprite:{uniforms:di([Y.sprite,Y.fog]),vertexShader:J.sprite_vert,fragmentShader:J.sprite_frag},background:{uniforms:{uvTransform:{value:new K},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:J.background_vert,fragmentShader:J.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new K}},vertexShader:J.backgroundCube_vert,fragmentShader:J.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:J.cube_vert,fragmentShader:J.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:J.equirect_vert,fragmentShader:J.equirect_frag},distance:{uniforms:di([Y.common,Y.displacementmap,{referencePosition:{value:new G},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:J.distance_vert,fragmentShader:J.distance_frag},shadow:{uniforms:di([Y.lights,Y.fog,{color:{value:new q(0)},opacity:{value:1}}]),vertexShader:J.shadow_vert,fragmentShader:J.shadow_frag}};Ea.physical={uniforms:di([Ea.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new K},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new K},clearcoatNormalScale:{value:new W(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new K},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new K},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new K},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new K},sheen:{value:0},sheenColor:{value:new q(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new K},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new K},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new K},transmissionSamplerSize:{value:new W},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new K},attenuationDistance:{value:0},attenuationColor:{value:new q(0)},specularColor:{value:new q(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new K},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new K},anisotropyVector:{value:new W},anisotropyMap:{value:null},anisotropyMapTransform:{value:new K}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag};var Da={r:0,b:0,g:0},Oa=new Nt,ka=new K;ka.set(-1,0,0,0,1,0,0,0,1);function Aa(e,t,n,r,i,a){let o=new q(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new Fr(new ai(1,1,1),new vi({name:`BackgroundCubeMaterial`,uniforms:ui(Ea.backgroundCube.uniforms),vertexShader:Ea.backgroundCube.vertexShader,fragmentShader:Ea.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(Oa.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(ka),l.material.toneMapped=_t.getTransfer(i.colorSpace)!==Re,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Fr(new li(2,2),new vi({name:`BackgroundMaterial`,uniforms:ui(Ea.background.uniforms),vertexShader:Ea.background.vertexShader,fragmentShader:Ea.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=_t.getTransfer(i.colorSpace)!==Re,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(Da,mi(e)),n.buffers.color.setClear(Da.r,Da.g,Da.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function ja(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function Ma(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function Na(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(V(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&V(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&V(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function Pa(e){let t=this,n=null,r=0,i=!1,a=!1,o=new hr,s=new K,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var Fa=class extends At{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new ei(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new ai(5,5,5),i=new vi({name:`CubemapFromEquirect`,uniforms:ui(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Fr(r,i),s=t.minFilter;return t.minFilter===1008&&(t.minFilter=o),new ca(1,10,this).update(e,a),t.minFilter=s,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},Ia=256,La=3,Ra=20,za=256,Ba=16,Va=3,Ha=new G,Ua=new q,Wa=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new ca(1,10,null),this._boxMesh=new Fr(new ai(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Ha}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(Ua));let h=new ca(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Za(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Xa(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Ia,ot(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?Ia:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Ga(e,!1,!1),n=Math.log2(e)-La;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Ga(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=Za()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Xa()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=qa(),this._integrationMaterial=Ja());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/Ba);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-Va)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(za*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Ya());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function Ga(e,t,n){return new Fa(e,{minFilter:c,generateMipmaps:t,type:g,colorSpace:z,depthBuffer:n})}function Ka(e,t,n){return new vi({name:e,uniforms:t,vertexShader:J.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function qa(){return Ka(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${za}u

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
	`)}function Ja(){return Ka(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Ba}},`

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
	`)}function Ya(){return Ka(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Ra}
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
	`)}function Xa(){return Ka(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function Za(){return Ka(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Qa(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return s(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new Fa(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new Wa(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new Wa(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function $a(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Xe(`WebGLRenderer: `+e+` extension not supported.`),t}}}function eo(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?Qn:Zn)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function to(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function no(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:H(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function ro(e,t,n){let r=new WeakMap,i=new Ot;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let g=new Float32Array(p*m*4*u),_=new jt(g,p,m,u);_.type=h,_.needsUpdate=!0;let v=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*v;e===!0&&(i.fromBufferAttribute(r,t),g[d+s+0]=i.x,g[d+s+1]=i.y,g[d+s+2]=i.z,g[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),g[d+s+4]=i.x,g[d+s+5]=i.y,g[d+s+6]=i.z,g[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),g[d+s+8]=i.x,g[d+s+9]=i.y,g[d+s+10]=i.z,g[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:_,size:new W(p,m)},r.set(o,d);function y(){_.dispose(),r.delete(o),o.removeEventListener(`dispose`,y)}o.addEventListener(`dispose`,y)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function io(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var ao={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function oo(e,t,n,r,i,a){let o=new At(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new dr;u.setAttribute(`position`,new $n([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new $n([0,2,0,0,2,0],2));let d=new yi({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new Fr(u,d),p=new ra(-1,1,1,-1,0,1),m=null,h=null,_=!1,v,b=null,x=[],S=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<x.length;n++){let r=x[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){x=e,S=x.length>0&&x[0].isRenderPass===!0;let t=o.width,n=o.height;x.length>0&&s===null&&(s=new At(t,n,{type:g,depthBuffer:!1,stencilBuffer:!1}),c=new At(t,n,{type:g,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&x.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new ni(t,n),a===!0&&(l.format=E,l.type=y)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<x.length;e++){let i=x[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(_||e.toneMapping===0&&x.length===0)return!1;if(b=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return S===!1&&e.setRenderTarget(o),v=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return S},this.end=function(e,t){e.toneMapping=v,_=!0;let n=o,r=s;for(let i=0;i<x.length;i++){let a=x[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},_t.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=ao[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(b),e.render(f,p),b=null,_=!1},this.isCompositing=function(){return _},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var so=new Dt,co=new ni(1,1),lo=new ri(1),uo=new jt,fo=new Mt,po=new ei,mo=[],ho=[],go=new Float32Array(16),_o=new Float32Array(9),vo=new Float32Array(4);function yo(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=mo[i];if(a===void 0&&(a=new Float32Array(i),mo[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function bo(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function xo(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function So(e,t){let n=ho[t];n===void 0&&(n=new Int32Array(t),ho[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function Co(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function wo(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(bo(n,t))return;e.uniform2fv(this.addr,t),xo(n,t)}}function To(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(bo(n,t))return;e.uniform3fv(this.addr,t),xo(n,t)}}function Eo(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(bo(n,t))return;e.uniform4fv(this.addr,t),xo(n,t)}}function Do(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(bo(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),xo(n,t)}else{if(bo(n,r))return;vo.set(r),e.uniformMatrix2fv(this.addr,!1,vo),xo(n,r)}}function Oo(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(bo(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),xo(n,t)}else{if(bo(n,r))return;_o.set(r),e.uniformMatrix3fv(this.addr,!1,_o),xo(n,r)}}function ko(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(bo(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),xo(n,t)}else{if(bo(n,r))return;go.set(r),e.uniformMatrix4fv(this.addr,!1,go),xo(n,r)}}function Ao(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function jo(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(bo(n,t))return;e.uniform2iv(this.addr,t),xo(n,t)}}function Mo(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(bo(n,t))return;e.uniform3iv(this.addr,t),xo(n,t)}}function No(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(bo(n,t))return;e.uniform4iv(this.addr,t),xo(n,t)}}function Po(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Fo(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(bo(n,t))return;e.uniform2uiv(this.addr,t),xo(n,t)}}function Io(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(bo(n,t))return;e.uniform3uiv(this.addr,t),xo(n,t)}}function Lo(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(bo(n,t))return;e.uniform4uiv(this.addr,t),xo(n,t)}}function Ro(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function zo(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?Ro(co):so,n.setTexture2D(t||a,i)}function Bo(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||fo,i)}function Vo(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?Ro(lo):po,n.setTextureCube(t||a,i)}function Ho(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||uo,i)}function Uo(e){switch(e){case 5126:return Co;case 35664:return wo;case 35665:return To;case 35666:return Eo;case 35674:return Do;case 35675:return Oo;case 35676:return ko;case 5124:case 35670:return Ao;case 35667:case 35671:return jo;case 35668:case 35672:return Mo;case 35669:case 35673:return No;case 5125:return Po;case 36294:return Fo;case 36295:return Io;case 36296:return Lo;case 35678:case 36198:case 36298:case 36306:case 35682:return zo;case 35679:case 36299:case 36307:return Bo;case 35680:case 36300:case 36308:case 36293:return Vo;case 36289:case 36303:case 36311:case 36292:return Ho}}function Wo(e,t){e.uniform1fv(this.addr,t)}function Go(e,t){let n=yo(t,this.size,2);e.uniform2fv(this.addr,n)}function Ko(e,t){let n=yo(t,this.size,3);e.uniform3fv(this.addr,n)}function qo(e,t){let n=yo(t,this.size,4);e.uniform4fv(this.addr,n)}function Jo(e,t){let n=yo(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Yo(e,t){let n=yo(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Xo(e,t){let n=yo(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function Zo(e,t){e.uniform1iv(this.addr,t)}function Qo(e,t){e.uniform2iv(this.addr,t)}function $o(e,t){e.uniform3iv(this.addr,t)}function es(e,t){e.uniform4iv(this.addr,t)}function ts(e,t){e.uniform1uiv(this.addr,t)}function ns(e,t){e.uniform2uiv(this.addr,t)}function rs(e,t){e.uniform3uiv(this.addr,t)}function is(e,t){e.uniform4uiv(this.addr,t)}function as(e,t,n){let r=this.cache,i=t.length,a=So(n,i);bo(r,a)||(e.uniform1iv(this.addr,a),xo(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?Ro(co):so;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function os(e,t,n){let r=this.cache,i=t.length,a=So(n,i);bo(r,a)||(e.uniform1iv(this.addr,a),xo(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||fo,a[e])}function ss(e,t,n){let r=this.cache,i=t.length,a=So(n,i);bo(r,a)||(e.uniform1iv(this.addr,a),xo(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?Ro(lo):po;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function cs(e,t,n){let r=this.cache,i=t.length,a=So(n,i);bo(r,a)||(e.uniform1iv(this.addr,a),xo(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||uo,a[e])}function ls(e){switch(e){case 5126:return Wo;case 35664:return Go;case 35665:return Ko;case 35666:return qo;case 35674:return Jo;case 35675:return Yo;case 35676:return Xo;case 5124:case 35670:return Zo;case 35667:case 35671:return Qo;case 35668:case 35672:return $o;case 35669:case 35673:return es;case 5125:return ts;case 36294:return ns;case 36295:return rs;case 36296:return is;case 35678:case 36198:case 36298:case 36306:case 35682:return as;case 35679:case 36299:case 36307:return os;case 35680:case 36300:case 36308:case 36293:return ss;case 36289:case 36303:case 36311:case 36292:return cs}}var us=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Uo(t.type)}},ds=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=ls(t.type)}},fs=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},ps=/(\w+)(\])?(\[|\.)?/g;function ms(e,t){e.seq.push(t),e.map[t.id]=t}function hs(e,t,n){let r=e.name,i=r.length;for(ps.lastIndex=0;;){let a=ps.exec(r),o=ps.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){ms(n,l===void 0?new us(s,e,t):new ds(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new fs(s),ms(n,e)),n=e}}}var gs=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);hs(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function _s(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var vs=37297,ys=0;function bs(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var xs=new K;function Ss(e){_t._getMatrix(xs,_t.workingColorSpace,e);let t=`mat3( ${xs.elements.map(e=>e.toFixed(4))} )`;switch(_t.getTransfer(e)){case B:return[t,`LinearTransferOETF`];case Re:return[t,`sRGBTransferOETF`];default:return V(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function Cs(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+bs(e.getShaderSource(t),r)}return i}function ws(e,t){let n=Ss(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var Ts={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function Es(e,t){let n=Ts[t];return n===void 0?(V(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var Ds=new G;function Os(){return _t.getLuminanceCoefficients(Ds),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Ds.x.toFixed(4)}, ${Ds.y.toFixed(4)}, ${Ds.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function ks(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Ms).join(`
`)}function As(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function js(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Ms(e){return e!==``}function Ns(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function Ps(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Fs=/^[ \t]*#include +<([\w\d./]+)>/gm;function Is(e){return e.replace(Fs,Ls)}function Ls(e,t){let n=J[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return Is(n)}var Rs=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function zs(e){return e.replace(Rs,Bs)}function Bs(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function Vs(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var Hs={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function Us(e){return Hs[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var Ws={302:`ENVMAP_MODE_REFRACTION`};function Gs(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:Ws[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var Ks={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function qs(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:Ks[e.combine]||`ENVMAP_BLENDING_NONE`}function Js(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Us(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=Gs(n),d=qs(n),f=ks(n),p=As(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Ms).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Ms).join(`
`),g.length>0&&(g+=`
`)):(h=[Vs(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Ms).join(`
`),g=[Vs(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:J.tonemapping_pars_fragment,n.toneMapping===0?``:Es(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,J.colorspace_pars_fragment,ws(`linearToOutputTexel`,n.outputColorSpace),Os(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Ms).join(`
`)),o=Is(o),o=Ns(o,n),o=Ps(o,n),s=Is(s),s=Ns(s,n),s=Ps(s,n),o=zs(o),s=zs(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=_s(i,i.VERTEX_SHADER,v),x=_s(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=Cs(i,b,`vertex`),n=Cs(i,x,`fragment`);H(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):V(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new gs(i,m),w=js(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,vs)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=ys++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var Ys=0,Xs=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Zs(e),t.set(e,n)),n}},Zs=class{constructor(e){this.id=Ys++,this.code=e,this.usedTimes=0}};function Qs(e){return e===1030||e===37490||e===36285}function $s(e,t,n,r,i,a){let o=new Wt,s=new Xs,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&V(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=Ea[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),j=m.isInstancedMesh===!0,M=m.isBatchedMesh===!0,N=!!i.map,te=!!i.matcap,P=!!b,ne=P&&b.isPMREMTexture===!0,F=!!i.aoMap,re=!!i.lightMap,ie=!!i.bumpMap&&i.wireframe===!1,ae=!!i.normalMap,oe=!!i.displacementMap,se=!!i.emissiveMap,I=!!i.metalnessMap,ce=!!i.roughnessMap,le=i.anisotropy>0,ue=i.clearcoat>0,de=i.diffuseRoughness>0,fe=i.dispersion>0,pe=i.retroreflectivity>0,me=i.iridescence>0,he=i.sheen>0,ge=i.transmission>0,_e=le&&!!i.anisotropyMap,ve=ue&&!!i.clearcoatMap,ye=ue&&!!i.clearcoatNormalMap,be=ue&&!!i.clearcoatRoughnessMap,xe=de&&!!i.diffuseRoughnessMap,Se=me&&!!i.iridescenceMap,Ce=me&&!!i.iridescenceThicknessMap,we=he&&!!i.sheenColorMap,Te=he&&!!i.sheenRoughnessMap,Ee=!!i.specularMap,De=!!i.specularColorMap,Oe=!!i.specularIntensityMap,ke=ge&&!!i.transmissionMap,Ae=ge&&!!i.thicknessMap,je=!!i.gradientMap,Me=!!i.alphaMap,L=i.alphaTest>0,Ne=!!i.alphaHash,Pe=!!i.extensions,Fe=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(Fe=e.toneMapping);let R=ne?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Ie={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:M,batchingColor:M&&m._colorsTexture!==null,instancing:j,instancingColor:j&&m.instanceColor!==null,instancingMorph:j&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:_t.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:N,matcap:te,envMap:P,envMapMode:P&&b.mapping,envMapPMREM:ne,envMapMaxLod:ne?R.length-1:null,envMapSize:ne?R[0].width:null,aoMap:F,lightMap:re,bumpMap:ie,normalMap:ae,displacementMap:oe,emissiveMap:se,normalMapObjectSpace:ae&&i.normalMapType===1,normalMapTangentSpace:ae&&i.normalMapType===0,packedNormalMap:ae&&i.normalMapType===0&&Qs(i.normalMap.format),metalnessMap:I,roughnessMap:ce,anisotropy:le,anisotropyMap:_e,clearcoat:ue,clearcoatMap:ve,clearcoatNormalMap:ye,clearcoatRoughnessMap:be,diffuseRoughness:de,diffuseRoughnessMap:xe,dispersion:fe,retroreflection:pe,iridescence:me,iridescenceMap:Se,iridescenceThicknessMap:Ce,sheen:he,sheenColorMap:we,sheenRoughnessMap:Te,specularMap:Ee,specularColorMap:De,specularIntensityMap:Oe,transmission:ge,transmissionMap:ke,thicknessMap:Ae,gradientMap:je,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Me,alphaTest:L,alphaHash:Ne,combine:i.combine,mapUv:N&&p(i.map.channel),aoMapUv:F&&p(i.aoMap.channel),lightMapUv:re&&p(i.lightMap.channel),bumpMapUv:ie&&p(i.bumpMap.channel),normalMapUv:ae&&p(i.normalMap.channel),displacementMapUv:oe&&p(i.displacementMap.channel),emissiveMapUv:se&&p(i.emissiveMap.channel),metalnessMapUv:I&&p(i.metalnessMap.channel),roughnessMapUv:ce&&p(i.roughnessMap.channel),anisotropyMapUv:_e&&p(i.anisotropyMap.channel),clearcoatMapUv:ve&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:ye&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:be&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:xe&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Se&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Ce&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:we&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:Te&&p(i.sheenRoughnessMap.channel),specularMapUv:Ee&&p(i.specularMap.channel),specularColorMapUv:De&&p(i.specularColorMap.channel),specularIntensityMapUv:Oe&&p(i.specularIntensityMap.channel),transmissionMapUv:ke&&p(i.transmissionMap.channel),thicknessMapUv:Ae&&p(i.thicknessMap.channel),alphaMapUv:Me&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(ae||le),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(N||Me),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&ae===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:Fe,decodeVideoTexture:N&&i.map.isVideoTexture===!0&&_t.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:se&&i.emissiveMap.isVideoTexture===!0&&_t.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Pe&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Pe&&i.extensions.multiDraw===!0||M)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Ie.vertexUv1s=c.has(1),Ie.vertexUv2s=c.has(2),Ie.vertexUv3s=c.has(3),c.clear(),Ie}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=Ea[t];n=hi.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new Js(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function ec(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function tc(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function nc(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function rc(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||tc),r.length>1&&r.sort(t||nc),i.length>1&&i.sort(t||nc)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function ic(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new rc,e.set(t,[i])):n>=r.length?(i=new rc,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function ac(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new G,color:new q};break;case`SpotLight`:n={position:new G,direction:new G,color:new q,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new G,color:new q,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new G,skyColor:new q,groundColor:new q};break;case`RectAreaLight`:n={color:new q,position:new G,halfWidth:new G,halfHeight:new G}}return e[t.id]=n,n}}}function oc(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new W};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new W,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var sc=0;function cc(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function lc(e){let t=new ac,n=oc(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new G);let i=new G,a=new Nt,o=new Nt;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(cc);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Y.LTC_FLOAT_1,r.rectAreaLTC2=Y.LTC_FLOAT_2):(r.rectAreaLTC1=Y.LTC_HALF_1,r.rectAreaLTC2=Y.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=sc++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function uc(e){let t=new lc(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function dc(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new uc(e),t.set(n,[a])):r>=i.length?(a=new uc(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var fc=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,pc=`uniform sampler2D shadow_pass;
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
}`,mc=[new G(1,0,0),new G(-1,0,0),new G(0,1,0),new G(0,-1,0),new G(0,0,1),new G(0,0,-1)],hc=[new G(0,-1,0),new G(0,-1,0),new G(0,0,1),new G(0,0,-1),new G(0,-1,0),new G(0,-1,0)],gc=new Nt,_c=new G,vc=new G;function yc(e,t,n){let i=new Zr,a=new W,s=new W,c=new Ot,l=new xi,u=new Si,d={},f=n.maxTextureSize,p={0:1,1:0,2:2},_=new vi({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new W},radius:{value:4}},vertexShader:fc,fragmentShader:pc}),v=_.clone();v.defines.HORIZONTAL_PASS=1;let y=new dr;y.setAttribute(`position`,new Xn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new Fr(y,_),x=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let S=this.type;this.render=function(t,n,l){if(x.enabled===!1||x.autoUpdate===!1&&x.needsUpdate===!1||t.length===0)return;this.type===2&&(V(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let u=e.getRenderTarget(),d=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),_=e.state;_.setBlending(0),_.buffers.depth.getReversed()===!0?_.buffers.color.setClear(0,0,0,0):_.buffers.color.setClear(1,1,1,1),_.buffers.depth.setTest(!0),_.setScissorTest(!1);let v=S!==this.type;v&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let u=0,d=t.length;u<d;u++){let d=t[u],p=d.shadow;if(p===void 0){V(`WebGLShadowMap:`,d,`has no shadow.`);continue}if(p.autoUpdate===!1&&p.needsUpdate===!1)continue;a.copy(p.mapSize);let y=p.getFrameExtents();a.multiply(y),s.copy(p.mapSize),(a.x>f||a.y>f)&&(a.x>f&&(s.x=Math.floor(f/y.x),a.x=s.x*y.x,p.mapSize.x=s.x),a.y>f&&(s.y=Math.floor(f/y.y),a.y=s.y*y.y,p.mapSize.y=s.y));let b=e.state.buffers.depth.getReversed();if(p.camera._reversedDepth=b,p.map===null||v===!0){if(p.map!==null&&(p.map.depthTexture!==null&&(p.map.depthTexture.dispose(),p.map.depthTexture=null),p.map.dispose()),this.type===3){if(d.isPointLight){V(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}p.map=new At(a.x,a.y,{format:k,type:g,minFilter:o,magFilter:o,generateMipmaps:!1}),p.map.texture.name=d.name+`.shadowMap`,p.map.depthTexture=new ni(a.x,a.y,h),p.map.depthTexture.name=d.name+`.shadowMapDepth`,p.map.depthTexture.format=T,p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=r,p.map.depthTexture.magFilter=r}else d.isPointLight?(p.map=new Fa(a.x),p.map.depthTexture=new ri(a.x,m)):(p.map=new At(a.x,a.y),p.map.depthTexture=new ni(a.x,a.y,m)),p.map.depthTexture.name=d.name+`.shadowMap`,p.map.depthTexture.format=T,this.type===1?(p.map.depthTexture.compareFunction=b?518:515,p.map.depthTexture.minFilter=o,p.map.depthTexture.magFilter=o):(p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=r,p.map.depthTexture.magFilter=r);p.camera.updateProjectionMatrix()}p.map.isWebGLCubeRenderTarget!==!0&&(p.map.width!==a.x||p.map.height!==a.y)&&p.map.setSize(a.x,a.y);let x=p.map.isWebGLCubeRenderTarget?6:p.getViewportCount();d.isPointLight!==!0&&p.updateMatrices(d,l);let S=p.camera.layers.mask&0xfffffffe?p.camera.layers:l.layers;for(let t=0;t<x;t++){let r=p.getCamera(t);if(d.isPointLight){let e=p.camera,n=p.matrix,r=d.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),_c.setFromMatrixPosition(d.matrixWorld),e.position.copy(_c),vc.copy(e.position),vc.add(mc[t]),e.up.copy(hc[t]),e.lookAt(vc),e.updateMatrixWorld(),n.makeTranslation(-_c.x,-_c.y,-_c.z),gc.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),p._frustum.setFromProjectionMatrix(gc,e.coordinateSystem,e.reversedDepth)}if(p.map.isWebGLCubeRenderTarget)e.setRenderTarget(p.map,t),e.clear();else{t===0&&(e.setRenderTarget(p.map),e.clear());let n=p.getViewport(t);c.set(s.x*n.x,s.y*n.y,s.x*n.z,s.y*n.w),_.viewport(c)}i=p.getFrustum(t),E(n,l,r,d,S,this.type)}p.isPointLightShadow!==!0&&this.type===3&&C(p,l),p.needsUpdate=!1}S=this.type,x.needsUpdate=!1,e.setRenderTarget(u,d,p)};function C(n,r){let i=t.update(b);_.defines.VSM_SAMPLES!==n.blurSamples&&(_.defines.VSM_SAMPLES=n.blurSamples,v.defines.VSM_SAMPLES=n.blurSamples,_.needsUpdate=!0,v.needsUpdate=!0),n.mapPass===null?n.mapPass=new At(a.x,a.y,{format:k,type:g}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),_.uniforms.shadow_pass.value=n.map.depthTexture,_.uniforms.resolution.value.set(n.map.width,n.map.height),_.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,i,_,b,null),v.uniforms.shadow_pass.value=n.mapPass.texture,v.uniforms.resolution.value.set(n.map.width,n.map.height),v.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,i,v,b,null)}function w(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?u:l,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=d[e];r===void 0&&(r={},d[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,D)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?p[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function E(n,r,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(i))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let i=t.update(n),s=n.material;if(Array.isArray(s)){let t=i.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=w(n,d,o,c);n.onBeforeShadow(e,n,r,a,i,t,u),e.renderBufferDirect(a,null,i,t,n,u),n.onAfterShadow(e,n,r,a,i,t,u)}}}else if(s.visible){let t=w(n,s,o,c);n.onBeforeShadow(e,n,r,a,i,t,null),e.renderBufferDirect(a,null,i,t,n,null),n.onAfterShadow(e,n,r,a,i,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)E(l[e],r,a,o,s,c)}function D(e){e.target.removeEventListener(`dispose`,D);for(let t in d){let n=d[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function bc(e,t){function n(){let t=!1,n=new Ot,r=null,i=new Ot(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?I(e.DEPTH_TEST):ce(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=Qe[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?I(e.STENCIL_TEST):ce(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new q(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,ee=null,j=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),M=!1,N=0,te=e.getParameter(e.VERSION);te.indexOf(`WebGL`)===-1?te.indexOf(`OpenGL ES`)!==-1&&(N=parseFloat(/^OpenGL ES (\d)/.exec(te)[1]),M=N>=2):(N=parseFloat(/^WebGL (\d)/.exec(te)[1]),M=N>=1);let P=null,ne={},F=e.getParameter(e.SCISSOR_BOX),re=e.getParameter(e.VIEWPORT),ie=new Ot().fromArray(F),ae=new Ot().fromArray(re);function oe(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let se={};se[e.TEXTURE_2D]=oe(e.TEXTURE_2D,e.TEXTURE_2D,1),se[e.TEXTURE_CUBE_MAP]=oe(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),se[e.TEXTURE_2D_ARRAY]=oe(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),se[e.TEXTURE_3D]=oe(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),I(e.DEPTH_TEST),o.setFunc(3),ge(!1),_e(1),I(e.CULL_FACE),me(0);function I(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function ce(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function le(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function ue(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function de(t){return h!==t&&(e.useProgram(t),h=t,!0)}let fe={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};fe[103]=e.MIN,fe[104]=e.MAX;let pe={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function me(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(ce(e.BLEND),g=!1);else if(g===!1&&(I(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:H(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:H(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:H(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:H(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(fe[n],fe[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(pe[r],pe[i],pe[o],pe[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function he(t,n){t.side===2?ce(e.CULL_FACE):I(e.CULL_FACE);let r=t.side===1;n&&(r=!r),ge(r),t.blending===1&&t.transparent===!1?me(0):me(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),ye(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?I(e.SAMPLE_ALPHA_TO_COVERAGE):ce(e.SAMPLE_ALPHA_TO_COVERAGE)}function ge(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function _e(t){t===0?ce(e.CULL_FACE):(I(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function ve(t){t!==k&&(M&&e.lineWidth(t),k=t)}function ye(t,n,r){t?(I(e.POLYGON_OFFSET_FILL),(A!==n||ee!==r)&&(A=n,ee=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):ce(e.POLYGON_OFFSET_FILL)}function be(t){t?I(e.SCISSOR_TEST):ce(e.SCISSOR_TEST)}function xe(t){t===void 0&&(t=e.TEXTURE0+j-1),P!==t&&(e.activeTexture(t),P=t)}function Se(t,n,r){r===void 0&&(r=P===null?e.TEXTURE0+j-1:P);let i=ne[r];i===void 0&&(i={type:void 0,texture:void 0},ne[r]=i),(i.type!==t||i.texture!==n)&&(P!==r&&(e.activeTexture(r),P=r),e.bindTexture(t,n||se[t]),i.type=t,i.texture=n)}function Ce(){let t=ne[P];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function we(){try{e.compressedTexImage2D(...arguments)}catch(e){H(`WebGLState:`,e)}}function Te(){try{e.compressedTexImage3D(...arguments)}catch(e){H(`WebGLState:`,e)}}function Ee(){try{e.texSubImage2D(...arguments)}catch(e){H(`WebGLState:`,e)}}function De(){try{e.texSubImage3D(...arguments)}catch(e){H(`WebGLState:`,e)}}function Oe(){try{e.compressedTexSubImage2D(...arguments)}catch(e){H(`WebGLState:`,e)}}function ke(){try{e.compressedTexSubImage3D(...arguments)}catch(e){H(`WebGLState:`,e)}}function Ae(){try{e.texStorage2D(...arguments)}catch(e){H(`WebGLState:`,e)}}function je(){try{e.texStorage3D(...arguments)}catch(e){H(`WebGLState:`,e)}}function Me(){try{e.texImage2D(...arguments)}catch(e){H(`WebGLState:`,e)}}function L(){try{e.texImage3D(...arguments)}catch(e){H(`WebGLState:`,e)}}function Ne(t){return d[t]===void 0?e.getParameter(t):d[t]}function Pe(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function Fe(t){ie.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ie.copy(t))}function R(t){ae.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ae.copy(t))}function Ie(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Le(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function z(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},P=null,ne={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new q(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,ee=null,ie.set(0,0,e.canvas.width,e.canvas.height),ae.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:I,disable:ce,bindFramebuffer:le,drawBuffers:ue,useProgram:de,setBlending:me,setMaterial:he,setFlipSided:ge,setCullFace:_e,setLineWidth:ve,setPolygonOffset:ye,setScissorTest:be,activeTexture:xe,bindTexture:Se,unbindTexture:Ce,compressedTexImage2D:we,compressedTexImage3D:Te,texImage2D:Me,texImage3D:L,pixelStorei:Pe,getParameter:Ne,updateUBOMapping:Ie,uniformBlockBinding:Le,texStorage2D:Ae,texStorage3D:je,texSubImage2D:Ee,texSubImage3D:De,compressedTexSubImage2D:Oe,compressedTexSubImage3D:ke,scissor:Fe,viewport:R,reset:z}}function xc(l,u,d,f,p,m,h){let g=u.has(`WEBGL_multisampled_render_to_texture`)?u.get(`WEBGL_multisampled_render_to_texture`):null,_=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),v=new W,y=new WeakMap,b=new Set,x,S=new WeakMap,C=new Set,w=new FinalizationRegistry(e=>C.delete(e)),T=!1;try{T=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function D(e,t){return T?new OffscreenCanvas(e,t):Ge(`canvas`)}function O(e,t,n){let r=1,i=ke(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);x===void 0&&(x=D(n,a));let o=t?D(n,a):x;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),V(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&V(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function k(e){return e.generateMipmaps}function A(e){l.generateMipmap(e)}function ee(e){return e.isWebGLCubeRenderTarget?l.TEXTURE_CUBE_MAP:e.isWebGL3DRenderTarget?l.TEXTURE_3D:e.isWebGLArrayRenderTarget||e.isCompressedArrayTexture?l.TEXTURE_2D_ARRAY:l.TEXTURE_2D}function j(e,t,n,r,i,a=!1){if(e!==null){if(l[e]!==void 0)return l[e];V(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+e+`'`)}let o;r&&(o=u.get(`EXT_texture_norm16`),o||V(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let s=t;if(t===l.RED&&(n===l.FLOAT&&(s=l.R32F),n===l.HALF_FLOAT&&(s=l.R16F),n===l.UNSIGNED_BYTE&&(s=l.R8),n===l.UNSIGNED_SHORT&&o&&(s=o.R16_EXT),n===l.SHORT&&o&&(s=o.R16_SNORM_EXT)),t===l.RED_INTEGER&&(n===l.UNSIGNED_BYTE&&(s=l.R8UI),n===l.UNSIGNED_SHORT&&(s=l.R16UI),n===l.UNSIGNED_INT&&(s=l.R32UI),n===l.BYTE&&(s=l.R8I),n===l.SHORT&&(s=l.R16I),n===l.INT&&(s=l.R32I)),t===l.RG&&(n===l.FLOAT&&(s=l.RG32F),n===l.HALF_FLOAT&&(s=l.RG16F),n===l.UNSIGNED_BYTE&&(s=l.RG8),n===l.UNSIGNED_SHORT&&o&&(s=o.RG16_EXT),n===l.SHORT&&o&&(s=o.RG16_SNORM_EXT)),t===l.RG_INTEGER&&(n===l.UNSIGNED_BYTE&&(s=l.RG8UI),n===l.UNSIGNED_SHORT&&(s=l.RG16UI),n===l.UNSIGNED_INT&&(s=l.RG32UI),n===l.BYTE&&(s=l.RG8I),n===l.SHORT&&(s=l.RG16I),n===l.INT&&(s=l.RG32I)),t===l.RGB_INTEGER&&(n===l.UNSIGNED_BYTE&&(s=l.RGB8UI),n===l.UNSIGNED_SHORT&&(s=l.RGB16UI),n===l.UNSIGNED_INT&&(s=l.RGB32UI),n===l.BYTE&&(s=l.RGB8I),n===l.SHORT&&(s=l.RGB16I),n===l.INT&&(s=l.RGB32I)),t===l.RGBA_INTEGER&&(n===l.UNSIGNED_BYTE&&(s=l.RGBA8UI),n===l.UNSIGNED_SHORT&&(s=l.RGBA16UI),n===l.UNSIGNED_INT&&(s=l.RGBA32UI),n===l.BYTE&&(s=l.RGBA8I),n===l.SHORT&&(s=l.RGBA16I),n===l.INT&&(s=l.RGBA32I)),t===l.RGB&&(n===l.UNSIGNED_SHORT&&o&&(s=o.RGB16_EXT),n===l.SHORT&&o&&(s=o.RGB16_SNORM_EXT),n===l.UNSIGNED_INT_5_9_9_9_REV&&(s=l.RGB9_E5),n===l.UNSIGNED_INT_10F_11F_11F_REV&&(s=l.R11F_G11F_B10F)),t===l.RGBA){let e=a?B:_t.getTransfer(i);n===l.FLOAT&&(s=l.RGBA32F),n===l.HALF_FLOAT&&(s=l.RGBA16F),n===l.UNSIGNED_BYTE&&(s=e===`srgb`?l.SRGB8_ALPHA8:l.RGBA8),n===l.UNSIGNED_SHORT&&o&&(s=o.RGBA16_EXT),n===l.SHORT&&o&&(s=o.RGBA16_SNORM_EXT),n===l.UNSIGNED_SHORT_4_4_4_4&&(s=l.RGBA4),n===l.UNSIGNED_SHORT_5_5_5_1&&(s=l.RGB5_A1)}return(s===l.R16F||s===l.R32F||s===l.RG16F||s===l.RG32F||s===l.RGBA16F||s===l.RGBA32F)&&u.get(`EXT_color_buffer_float`),s}function M(e,t){let n;return e?t===null||t===1014||t===1020?n=l.DEPTH24_STENCIL8:t===1015?n=l.DEPTH32F_STENCIL8:t===1012&&(n=l.DEPTH24_STENCIL8,V(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):t===null||t===1014||t===1020?n=l.DEPTH_COMPONENT24:t===1015?n=l.DEPTH_COMPONENT32F:t===1012&&(n=l.DEPTH_COMPONENT16),n}function N(e,t){return k(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function te(e){let t=new WeakRef(e);f.get(e).__ref=t,C.add(t),w.register(e,t,t)}function P(e){let t=f.get(e).__ref;t!==void 0&&(C.delete(t),w.unregister(t))}function ne(e){re(e.target)}function F(e){ie(e.target)}function re(e){e.removeEventListener(`dispose`,ne),P(e),ae(e),e.isVideoTexture&&y.delete(e),e.isHTMLTexture&&b.delete(e)}function ie(e){e.removeEventListener(`dispose`,F),P(e),se(e)}function ae(e){let t=f.get(e);if(t.__webglInit===void 0)return;let n=e.source,r=S.get(n);if(r){let i=r[t.__cacheKey];i.usedTimes--,i.usedTimes===0&&oe(e),Object.keys(r).length===0&&S.delete(n)}f.remove(e)}function oe(e){let t=f.get(e);l.deleteTexture(t.__webglTexture);let n=e.source,r=S.get(n);delete r[t.__cacheKey],h.memory.textures--}function se(e){let t=f.get(e);t.__depthDisposeCallback&&t.__depthDisposeCallback();let n=e.depthTexture;if(n&&n.renderTarget===e&&re(n),e.isWebGLCubeRenderTarget)for(let e=0;e<6;e++){if(Array.isArray(t.__webglFramebuffer[e]))for(let n=0;n<t.__webglFramebuffer[e].length;n++)l.deleteFramebuffer(t.__webglFramebuffer[e][n]);else l.deleteFramebuffer(t.__webglFramebuffer[e]);t.__webglDepthbuffer&&l.deleteRenderbuffer(t.__webglDepthbuffer[e])}else{if(Array.isArray(t.__webglFramebuffer))for(let e=0;e<t.__webglFramebuffer.length;e++)l.deleteFramebuffer(t.__webglFramebuffer[e]);else l.deleteFramebuffer(t.__webglFramebuffer);if(t.__webglDepthbuffer&&l.deleteRenderbuffer(t.__webglDepthbuffer),t.__webglMultisampledFramebuffer&&l.deleteFramebuffer(t.__webglMultisampledFramebuffer),t.__webglColorRenderbuffer)for(let e=0;e<t.__webglColorRenderbuffer.length;e++)t.__webglColorRenderbuffer[e]&&l.deleteRenderbuffer(t.__webglColorRenderbuffer[e]);t.__webglDepthRenderbuffer&&l.deleteRenderbuffer(t.__webglDepthRenderbuffer)}let r=e.textures;for(let e=0,t=r.length;e<t;e++){let t=f.get(r[e]);t.__webglTexture&&(l.deleteTexture(t.__webglTexture),h.memory.textures--),f.remove(r[e])}f.remove(e)}let I=0;function ce(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function le(e,t){let n=f.get(e);if(e.isVideoTexture&&De(e),e.isRenderTargetTexture===!1&&e.isExternalTexture!==!0&&e.version>0&&n.__version!==e.version){let r=e.image;if(r===null)V(`WebGLRenderer: Texture marked for update but no image data found.`);else if(r.complete===!1)V(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ve(n,e,t);return}}else e.isExternalTexture&&(n.__webglTexture=e.sourceTexture?e.sourceTexture:null);d.bindTexture(l.TEXTURE_2D,n.__webglTexture,l.TEXTURE0+t)}function ue(e,t){let n=f.get(e);e.version>0&&n.__version!==e.version?ye(n,e,t):d.bindTexture(l.TEXTURE_CUBE_MAP,n.__webglTexture,l.TEXTURE0+t)}let de={[e]:l.REPEAT,[t]:l.CLAMP_TO_EDGE,[n]:l.MIRRORED_REPEAT},fe={[r]:l.NEAREST,[i]:l.NEAREST_MIPMAP_NEAREST,[a]:l.NEAREST_MIPMAP_LINEAR,[o]:l.LINEAR,[s]:l.LINEAR_MIPMAP_NEAREST,[c]:l.LINEAR_MIPMAP_LINEAR},pe={512:l.NEVER,519:l.ALWAYS,513:l.LESS,515:l.LEQUAL,514:l.EQUAL,518:l.GEQUAL,516:l.GREATER,517:l.NOTEQUAL};function me(e,t){if(t.type===1015&&u.has(`OES_texture_float_linear`)===!1&&(t.magFilter===1006||t.magFilter===1007||t.magFilter===1005||t.magFilter===1008||t.minFilter===1006||t.minFilter===1007||t.minFilter===1005||t.minFilter===1008)&&V(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),l.texParameteri(e,l.TEXTURE_WRAP_S,de[t.wrapS]),l.texParameteri(e,l.TEXTURE_WRAP_T,de[t.wrapT]),(e===l.TEXTURE_3D||e===l.TEXTURE_2D_ARRAY)&&l.texParameteri(e,l.TEXTURE_WRAP_R,de[t.wrapR]),l.texParameteri(e,l.TEXTURE_MAG_FILTER,fe[t.magFilter]),l.texParameteri(e,l.TEXTURE_MIN_FILTER,fe[t.minFilter]),t.compareFunction&&(l.texParameteri(e,l.TEXTURE_COMPARE_MODE,l.COMPARE_REF_TO_TEXTURE),l.texParameteri(e,l.TEXTURE_COMPARE_FUNC,pe[t.compareFunction])),u.has(`EXT_texture_filter_anisotropic`)===!0){if(t.magFilter===1003||t.minFilter!==1005&&t.minFilter!==1008||t.type===1015&&u.has(`OES_texture_float_linear`)===!1)return;if(t.anisotropy>1||f.get(t).__currentAnisotropy){let n=u.get(`EXT_texture_filter_anisotropic`);l.texParameterf(e,n.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(t.anisotropy,p.getMaxAnisotropy())),f.get(t).__currentAnisotropy=t.anisotropy}}}function he(e,t){let n=!1;e.__webglInit===void 0&&(e.__webglInit=!0,t.addEventListener(`dispose`,ne),te(t));let r=t.source,i=S.get(r);i===void 0&&(i={},S.set(r,i));let a=ce(t);if(a!==e.__cacheKey){i[a]===void 0&&(i[a]={texture:l.createTexture(),usedTimes:0},h.memory.textures++,n=!0),i[a].usedTimes++;let r=i[e.__cacheKey];r!==void 0&&(i[e.__cacheKey].usedTimes--,r.usedTimes===0&&oe(t)),e.__cacheKey=a,e.__webglTexture=i[a].texture}return n}function ge(e,t,n){return Math.floor(Math.floor(e/n)/t)}function _e(e,t,n,r){let i=e.updateRanges;if(i.length===0)d.texSubImage2D(l.TEXTURE_2D,0,0,0,t.width,t.height,n,r,t.data);else{i.sort((e,t)=>e.start-t.start);let a=0;for(let e=1;e<i.length;e++){let n=i[a],r=i[e],o=n.start+n.count,s=ge(r.start,t.width,4),c=ge(n.start,t.width,4);r.start<=o+1&&s===c&&ge(r.start+r.count-1,t.width,4)===s?n.count=Math.max(n.count,r.start+r.count-n.start):(++a,i[a]=r)}i.length=a+1;let o=d.getParameter(l.UNPACK_ROW_LENGTH),s=d.getParameter(l.UNPACK_SKIP_PIXELS),c=d.getParameter(l.UNPACK_SKIP_ROWS);d.pixelStorei(l.UNPACK_ROW_LENGTH,t.width);for(let e=0,a=i.length;e<a;e++){let a=i[e],o=Math.floor(a.start/4),s=Math.ceil(a.count/4),c=o%t.width,u=Math.floor(o/t.width),f=s;d.pixelStorei(l.UNPACK_SKIP_PIXELS,c),d.pixelStorei(l.UNPACK_SKIP_ROWS,u),d.texSubImage2D(l.TEXTURE_2D,0,c,u,f,1,n,r,t.data)}e.clearUpdateRanges(),d.pixelStorei(l.UNPACK_ROW_LENGTH,o),d.pixelStorei(l.UNPACK_SKIP_PIXELS,s),d.pixelStorei(l.UNPACK_SKIP_ROWS,c)}}function ve(e,t,n){let r=l.TEXTURE_2D;(t.isDataArrayTexture||t.isCompressedArrayTexture)&&(r=l.TEXTURE_2D_ARRAY),t.isData3DTexture&&(r=l.TEXTURE_3D);let i=he(e,t),a=t.source;d.bindTexture(r,e.__webglTexture,l.TEXTURE0+n);let o=f.get(a);if(a.version!==o.__version||i===!0){if(d.activeTexture(l.TEXTURE0+n),!(typeof ImageBitmap<`u`&&t.image instanceof ImageBitmap)){let e=_t.getPrimaries(_t.workingColorSpace),n=t.colorSpace===``?null:_t.getPrimaries(t.colorSpace),r=t.colorSpace===``||e===n?l.NONE:l.BROWSER_DEFAULT_WEBGL;d.pixelStorei(l.UNPACK_FLIP_Y_WEBGL,t.flipY),d.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),d.pixelStorei(l.UNPACK_COLORSPACE_CONVERSION_WEBGL,r)}d.pixelStorei(l.UNPACK_ALIGNMENT,t.unpackAlignment);let e=O(t.image,!1,p.maxTextureSize);e=Oe(t,e);let s=m.convert(t.format,t.colorSpace),c=m.convert(t.type),u=j(t.internalFormat,s,c,t.normalized,t.colorSpace,t.isVideoTexture);me(r,t);let f,h=t.mipmaps,g=t.isVideoTexture!==!0,_=o.__version===void 0||i===!0,v=a.dataReady,y=N(t,e);if(t.isDepthTexture)u=M(t.format===E,t.type),_&&(g?d.texStorage2D(l.TEXTURE_2D,1,u,e.width,e.height):d.texImage2D(l.TEXTURE_2D,0,u,e.width,e.height,0,s,c,null));else if(t.isDataTexture){if(h.length>0){g&&_&&d.texStorage2D(l.TEXTURE_2D,y,u,h[0].width,h[0].height);for(let e=0,t=h.length;e<t;e++)f=h[e],g?v&&d.texSubImage2D(l.TEXTURE_2D,e,0,0,f.width,f.height,s,c,f.data):d.texImage2D(l.TEXTURE_2D,e,u,f.width,f.height,0,s,c,f.data);t.generateMipmaps=!1}else g?(_&&d.texStorage2D(l.TEXTURE_2D,y,u,e.width,e.height),v&&_e(t,e,s,c)):d.texImage2D(l.TEXTURE_2D,0,u,e.width,e.height,0,s,c,e.data)}else if(t.isCompressedTexture){if(t.isCompressedArrayTexture){g&&_&&d.texStorage3D(l.TEXTURE_2D_ARRAY,y,u,h[0].width,h[0].height,e.depth);for(let n=0,r=h.length;n<r;n++)if(f=h[n],t.format!==1023){if(s!==null){if(g){if(v){if(t.layerUpdates.size>0){let e=Sa(f.width,f.height,t.format,t.type);for(let r of t.layerUpdates){let t=f.data.subarray(r*e/f.data.BYTES_PER_ELEMENT,(r+1)*e/f.data.BYTES_PER_ELEMENT);d.compressedTexSubImage3D(l.TEXTURE_2D_ARRAY,n,0,0,r,f.width,f.height,1,s,t)}}else d.compressedTexSubImage3D(l.TEXTURE_2D_ARRAY,n,0,0,0,f.width,f.height,e.depth,s,f.data)}}else d.compressedTexImage3D(l.TEXTURE_2D_ARRAY,n,u,f.width,f.height,e.depth,0,f.data,0,0)}else V(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else g?v&&d.texSubImage3D(l.TEXTURE_2D_ARRAY,n,0,0,0,f.width,f.height,e.depth,s,c,f.data):d.texImage3D(l.TEXTURE_2D_ARRAY,n,u,f.width,f.height,e.depth,0,s,c,f.data);t.layerUpdates.size>0&&t.clearLayerUpdates()}else{g&&_&&d.texStorage2D(l.TEXTURE_2D,y,u,h[0].width,h[0].height);for(let e=0,n=h.length;e<n;e++)f=h[e],t.format===1023?g?v&&d.texSubImage2D(l.TEXTURE_2D,e,0,0,f.width,f.height,s,c,f.data):d.texImage2D(l.TEXTURE_2D,e,u,f.width,f.height,0,s,c,f.data):s===null?V(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):g?v&&d.compressedTexSubImage2D(l.TEXTURE_2D,e,0,0,f.width,f.height,s,f.data):d.compressedTexImage2D(l.TEXTURE_2D,e,u,f.width,f.height,0,f.data)}}else if(t.isDataArrayTexture){if(g){if(_&&d.texStorage3D(l.TEXTURE_2D_ARRAY,y,u,e.width,e.height,e.depth),v){if(t.layerUpdates.size>0){let n=Sa(e.width,e.height,t.format,t.type);for(let r of t.layerUpdates){let t=e.data.subarray(r*n/e.data.BYTES_PER_ELEMENT,(r+1)*n/e.data.BYTES_PER_ELEMENT);d.texSubImage3D(l.TEXTURE_2D_ARRAY,0,0,0,r,e.width,e.height,1,s,c,t)}t.clearLayerUpdates()}else d.texSubImage3D(l.TEXTURE_2D_ARRAY,0,0,0,0,e.width,e.height,e.depth,s,c,e.data)}}else d.texImage3D(l.TEXTURE_2D_ARRAY,0,u,e.width,e.height,e.depth,0,s,c,e.data)}else if(t.isData3DTexture)g?(_&&d.texStorage3D(l.TEXTURE_3D,y,u,e.width,e.height,e.depth),v&&d.texSubImage3D(l.TEXTURE_3D,0,0,0,0,e.width,e.height,e.depth,s,c,e.data)):d.texImage3D(l.TEXTURE_3D,0,u,e.width,e.height,e.depth,0,s,c,e.data);else if(t.isFramebufferTexture){if(_){if(g)d.texStorage2D(l.TEXTURE_2D,y,u,e.width,e.height);else{let t=e.width,n=e.height;for(let e=0;e<y;e++)d.texImage2D(l.TEXTURE_2D,e,u,t,n,0,s,c,null),t>>=1,n>>=1}}}else if(t.isHTMLTexture){if(`texElementImage2D`in l){let n=l.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),e.parentNode!==n){n.appendChild(e),b.add(t),n.onpaint=e=>{let t=e.changedElements;for(let e of b)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(l.texElementImage2D.length===3)l.texElementImage2D(l.TEXTURE_2D,l.RGBA8,e);else{let t=l.RGBA,n=l.RGBA,r=l.UNSIGNED_BYTE;l.texElementImage2D(l.TEXTURE_2D,0,t,n,r,e)}l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MIN_FILTER,l.LINEAR),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_S,l.CLAMP_TO_EDGE),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_T,l.CLAMP_TO_EDGE)}}else if(h.length>0){if(g&&_){let e=ke(h[0]);d.texStorage2D(l.TEXTURE_2D,y,u,e.width,e.height)}for(let e=0,t=h.length;e<t;e++)f=h[e],g?v&&d.texSubImage2D(l.TEXTURE_2D,e,0,0,s,c,f):d.texImage2D(l.TEXTURE_2D,e,u,s,c,f);t.generateMipmaps=!1}else if(g){if(_){let t=ke(e);d.texStorage2D(l.TEXTURE_2D,y,u,t.width,t.height)}v&&d.texSubImage2D(l.TEXTURE_2D,0,0,0,s,c,e)}else d.texImage2D(l.TEXTURE_2D,0,u,s,c,e);k(t)&&t.mipmapsAutoUpdate===!0&&A(r),o.__version=a.version,t.onUpdate&&t.onUpdate(t)}e.__version=t.version}function ye(e,t,n){if(t.image.length!==6)return;let r=he(e,t),i=t.source;d.bindTexture(l.TEXTURE_CUBE_MAP,e.__webglTexture,l.TEXTURE0+n);let a=f.get(i);if(i.version!==a.__version||r===!0){d.activeTexture(l.TEXTURE0+n);let e=_t.getPrimaries(_t.workingColorSpace),o=t.colorSpace===``?null:_t.getPrimaries(t.colorSpace),s=t.colorSpace===``||e===o?l.NONE:l.BROWSER_DEFAULT_WEBGL;d.pixelStorei(l.UNPACK_FLIP_Y_WEBGL,t.flipY),d.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),d.pixelStorei(l.UNPACK_ALIGNMENT,t.unpackAlignment),d.pixelStorei(l.UNPACK_COLORSPACE_CONVERSION_WEBGL,s);let c=t.isCompressedTexture||t.image[0].isCompressedTexture,u=t.image[0]&&t.image[0].isDataTexture,f=[];for(let e=0;e<6;e++)!c&&!u?f[e]=O(t.image[e],!0,p.maxCubemapSize):f[e]=u?t.image[e].image:t.image[e],f[e]=Oe(t,f[e]);let h=f[0],g=m.convert(t.format,t.colorSpace),_=m.convert(t.type),v=j(t.internalFormat,g,_,t.normalized,t.colorSpace),y=t.isVideoTexture!==!0,b=a.__version===void 0||r===!0,x=i.dataReady,S=N(t,h);me(l.TEXTURE_CUBE_MAP,t);let C;if(t.isDepthTexture){if(v=M(t.format===E,t.type),b){if(y)d.texStorage2D(l.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let e=0;e<6;e++)d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,v,h.width,h.height,0,g,_,null)}}else if(c){y&&b&&d.texStorage2D(l.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let e=0;e<6;e++){C=f[e].mipmaps;for(let n=0;n<C.length;n++){let r=C[n];t.format===1023?y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,n,0,0,r.width,r.height,g,_,r.data):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,n,v,r.width,r.height,0,g,_,r.data):g===null?V(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&d.compressedTexSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,n,0,0,r.width,r.height,g,r.data):d.compressedTexImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,n,v,r.width,r.height,0,r.data)}}}else{if(C=t.mipmaps,y&&b){C.length>0&&S++;let e=ke(f[0]);d.texStorage2D(l.TEXTURE_CUBE_MAP,S,v,e.width,e.height)}for(let e=0;e<6;e++)if(u){y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,0,0,f[e].width,f[e].height,g,_,f[e].data):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,v,f[e].width,f[e].height,0,g,_,f[e].data);for(let t=0;t<C.length;t++){let n=C[t].image[e].image;y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,t+1,0,0,n.width,n.height,g,_,n.data):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,t+1,v,n.width,n.height,0,g,_,n.data)}}else{y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,0,0,g,_,f[e]):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,v,g,_,f[e]);for(let t=0;t<C.length;t++){let n=C[t];y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,t+1,0,0,g,_,n.image[e]):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,t+1,v,g,_,n.image[e])}}}k(t)&&t.mipmapsAutoUpdate===!0&&A(l.TEXTURE_CUBE_MAP),a.__version=i.version,t.onUpdate&&t.onUpdate(t)}e.__version=t.version}function be(e,t,n,r,i,a){let o=m.convert(n.format,n.colorSpace),s=m.convert(n.type),c=j(n.internalFormat,o,s,n.normalized,n.colorSpace),u=f.get(t),p=f.get(n);if(p.__renderTarget=t,!u.__hasExternalTextures){let e=Math.max(1,t.width>>a),n=Math.max(1,t.height>>a);i===l.TEXTURE_3D||i===l.TEXTURE_2D_ARRAY?d.texImage3D(i,a,c,e,n,t.depth,0,o,s,null):d.texImage2D(i,a,c,e,n,0,o,s,null)}d.bindFramebuffer(l.FRAMEBUFFER,e),Ee(t)?g.framebufferTexture2DMultisampleEXT(l.FRAMEBUFFER,r,i,p.__webglTexture,0,Te(t)):(i===l.TEXTURE_2D||i>=l.TEXTURE_CUBE_MAP_POSITIVE_X&&i<=l.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&l.framebufferTexture2D(l.FRAMEBUFFER,r,i,p.__webglTexture,a),d.bindFramebuffer(l.FRAMEBUFFER,null)}function xe(e,t,n){if(l.bindRenderbuffer(l.RENDERBUFFER,e),t.depthBuffer){let r=t.depthTexture,i=r&&r.isDepthTexture?r.type:null,a=M(t.stencilBuffer,i),o=t.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT;Ee(t)?g.renderbufferStorageMultisampleEXT(l.RENDERBUFFER,Te(t),a,t.width,t.height):n?l.renderbufferStorageMultisample(l.RENDERBUFFER,Te(t),a,t.width,t.height):l.renderbufferStorage(l.RENDERBUFFER,a,t.width,t.height),l.framebufferRenderbuffer(l.FRAMEBUFFER,o,l.RENDERBUFFER,e)}else{let e=t.textures;for(let r=0;r<e.length;r++){let i=e[r],a=m.convert(i.format,i.colorSpace),o=m.convert(i.type),s=j(i.internalFormat,a,o,i.normalized,i.colorSpace);Ee(t)?g.renderbufferStorageMultisampleEXT(l.RENDERBUFFER,Te(t),s,t.width,t.height):n?l.renderbufferStorageMultisample(l.RENDERBUFFER,Te(t),s,t.width,t.height):l.renderbufferStorage(l.RENDERBUFFER,s,t.width,t.height)}}l.bindRenderbuffer(l.RENDERBUFFER,null)}function Se(e,t,n){let r=t.isWebGLCubeRenderTarget===!0;if(d.bindFramebuffer(l.FRAMEBUFFER,e),!(t.depthTexture&&t.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let i=f.get(t.depthTexture);i.__renderTarget=t;let a=r?t.depthTexture.image[0]:t.depthTexture.image;i.__webglTexture&&a.width===t.width&&a.height===t.height||(a.width=t.width,a.height=t.height,t.depthTexture.needsUpdate=!0),r?ue(t.depthTexture,0):le(t.depthTexture,0);let o=i.__webglTexture,s=Te(t),c=r?l.TEXTURE_CUBE_MAP_POSITIVE_X+n:l.TEXTURE_2D,u=t.depthTexture.format===1027?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT;if(t.depthTexture.format===1026)Ee(t)?g.framebufferTexture2DMultisampleEXT(l.FRAMEBUFFER,u,c,o,0,s):l.framebufferTexture2D(l.FRAMEBUFFER,u,c,o,0);else if(t.depthTexture.format===1027)Ee(t)?g.framebufferTexture2DMultisampleEXT(l.FRAMEBUFFER,u,c,o,0,s):l.framebufferTexture2D(l.FRAMEBUFFER,u,c,o,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function Ce(e){let t=f.get(e),n=e.isWebGLCubeRenderTarget===!0;if(t.__boundDepthTexture!==e.depthTexture){let n=e.depthTexture;if(t.__depthDisposeCallback&&t.__depthDisposeCallback(),n){let e=()=>{delete t.__boundDepthTexture,delete t.__depthDisposeCallback,n.removeEventListener(`dispose`,e)};n.addEventListener(`dispose`,e),t.__depthDisposeCallback=e}t.__boundDepthTexture=n}if(e.depthTexture&&!t.__autoAllocateDepthBuffer){if(n)for(let n=0;n<6;n++)Se(t.__webglFramebuffer[n],e,n);else e.texture.mipmaps.length>0?Se(t.__webglFramebuffer[0],e,0):Se(t.__webglFramebuffer,e,0)}else if(n){t.__webglDepthbuffer=[];for(let n=0;n<6;n++)if(d.bindFramebuffer(l.FRAMEBUFFER,t.__webglFramebuffer[n]),t.__webglDepthbuffer[n]===void 0)t.__webglDepthbuffer[n]=l.createRenderbuffer(),xe(t.__webglDepthbuffer[n],e,!1);else{let r=e.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT,i=t.__webglDepthbuffer[n];l.bindRenderbuffer(l.RENDERBUFFER,i),l.framebufferRenderbuffer(l.FRAMEBUFFER,r,l.RENDERBUFFER,i)}}else if(e.texture.mipmaps.length>0?d.bindFramebuffer(l.FRAMEBUFFER,t.__webglFramebuffer[0]):d.bindFramebuffer(l.FRAMEBUFFER,t.__webglFramebuffer),t.__webglDepthbuffer===void 0)t.__webglDepthbuffer=l.createRenderbuffer(),xe(t.__webglDepthbuffer,e,!1);else{let n=e.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT,r=t.__webglDepthbuffer;l.bindRenderbuffer(l.RENDERBUFFER,r),l.framebufferRenderbuffer(l.FRAMEBUFFER,n,l.RENDERBUFFER,r)}d.bindFramebuffer(l.FRAMEBUFFER,null)}let we=[];function Te(e){return Math.min(p.maxSamples,e.samples)}function Ee(e){let t=f.get(e);return e.samples>0&&u.has(`WEBGL_multisampled_render_to_texture`)===!0&&t.__useRenderToTexture!==!1}function De(e){let t=h.render.frame;y.get(e)!==t&&(y.set(e,t),e.update())}function Oe(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(_t.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&V(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):H(`WebGLTextures: Unsupported texture color space:`,n)),t}function ke(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(v.width=e.naturalWidth||e.width,v.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(v.width=e.displayWidth,v.height=e.displayHeight):(v.width=e.width,v.height=e.height),v}this.allocateTextureUnit=function(){let e=I;return e>=p.maxTextures&&V(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+p.maxTextures),I+=1,e},this.resetTextureUnits=function(){I=0},this.getTextureUnits=function(){return I},this.setTextureUnits=function(e){I=e},this.setTexture2D=le,this.setTexture2DArray=function(e,t){let n=f.get(e);e.isRenderTargetTexture===!1&&e.version>0&&n.__version!==e.version?ve(n,e,t):(e.isExternalTexture&&(n.__webglTexture=e.sourceTexture?e.sourceTexture:null),d.bindTexture(l.TEXTURE_2D_ARRAY,n.__webglTexture,l.TEXTURE0+t))},this.setTexture3D=function(e,t){let n=f.get(e);e.isRenderTargetTexture===!1&&e.version>0&&n.__version!==e.version?ve(n,e,t):d.bindTexture(l.TEXTURE_3D,n.__webglTexture,l.TEXTURE0+t)},this.setTextureCube=ue,this.rebindTextures=function(e,t,n){let r=f.get(e);t!==void 0&&be(r.__webglFramebuffer,e,e.texture,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,0),n!==void 0&&Ce(e)},this.setupRenderTarget=function(e){let t=e.texture,n=f.get(e),r=f.get(t);e.addEventListener(`dispose`,F),te(e);let i=e.textures,a=e.isWebGLCubeRenderTarget===!0,o=i.length>1;if(o||(r.__webglTexture===void 0&&(r.__webglTexture=l.createTexture()),r.__version=t.version,h.memory.textures++),a){n.__webglFramebuffer=[];for(let e=0;e<6;e++)if(t.mipmaps.length>0){n.__webglFramebuffer[e]=[];for(let r=0;r<t.mipmaps.length;r++)n.__webglFramebuffer[e][r]=l.createFramebuffer()}else n.__webglFramebuffer[e]=l.createFramebuffer()}else{if(t.mipmaps.length>0){n.__webglFramebuffer=[];for(let e=0;e<t.mipmaps.length;e++)n.__webglFramebuffer[e]=l.createFramebuffer()}else n.__webglFramebuffer=l.createFramebuffer();if(o)for(let e=0,t=i.length;e<t;e++){let t=f.get(i[e]);t.__webglTexture===void 0&&(t.__webglTexture=l.createTexture(),h.memory.textures++)}if(e.samples>0&&Ee(e)===!1){n.__webglMultisampledFramebuffer=l.createFramebuffer(),n.__webglColorRenderbuffer=[],d.bindFramebuffer(l.FRAMEBUFFER,n.__webglMultisampledFramebuffer);for(let t=0;t<i.length;t++){let r=i[t];n.__webglColorRenderbuffer[t]=l.createRenderbuffer(),l.bindRenderbuffer(l.RENDERBUFFER,n.__webglColorRenderbuffer[t]);let a=m.convert(r.format,r.colorSpace),o=m.convert(r.type),s=j(r.internalFormat,a,o,r.normalized,r.colorSpace,e.isXRRenderTarget===!0),c=Te(e);l.renderbufferStorageMultisample(l.RENDERBUFFER,c,s,e.width,e.height),l.framebufferRenderbuffer(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0+t,l.RENDERBUFFER,n.__webglColorRenderbuffer[t])}l.bindRenderbuffer(l.RENDERBUFFER,null),e.depthBuffer&&(n.__webglDepthRenderbuffer=l.createRenderbuffer(),xe(n.__webglDepthRenderbuffer,e,!0)),d.bindFramebuffer(l.FRAMEBUFFER,null)}}if(a){d.bindTexture(l.TEXTURE_CUBE_MAP,r.__webglTexture),me(l.TEXTURE_CUBE_MAP,t);for(let r=0;r<6;r++)if(t.mipmaps.length>0)for(let i=0;i<t.mipmaps.length;i++)be(n.__webglFramebuffer[r][i],e,t,l.COLOR_ATTACHMENT0,l.TEXTURE_CUBE_MAP_POSITIVE_X+r,i);else be(n.__webglFramebuffer[r],e,t,l.COLOR_ATTACHMENT0,l.TEXTURE_CUBE_MAP_POSITIVE_X+r,0);k(t)?A(l.TEXTURE_CUBE_MAP):t.mipmaps.length>0&&l.texParameteri(l.TEXTURE_CUBE_MAP,l.TEXTURE_MAX_LEVEL,t.mipmaps.length-1),d.unbindTexture()}else if(o){for(let t=0,r=i.length;t<r;t++){let r=i[t],a=f.get(r),o=l.TEXTURE_2D;(e.isWebGL3DRenderTarget||e.isWebGLArrayRenderTarget)&&(o=e.isWebGL3DRenderTarget?l.TEXTURE_3D:l.TEXTURE_2D_ARRAY),d.bindTexture(o,a.__webglTexture),me(o,r),be(n.__webglFramebuffer,e,r,l.COLOR_ATTACHMENT0+t,o,0),k(r)&&A(o)}d.unbindTexture()}else{let i=l.TEXTURE_2D;if((e.isWebGL3DRenderTarget||e.isWebGLArrayRenderTarget)&&(i=e.isWebGL3DRenderTarget?l.TEXTURE_3D:l.TEXTURE_2D_ARRAY),d.bindTexture(i,r.__webglTexture),me(i,t),t.mipmaps.length>0)for(let r=0;r<t.mipmaps.length;r++)be(n.__webglFramebuffer[r],e,t,l.COLOR_ATTACHMENT0,i,r);else be(n.__webglFramebuffer,e,t,l.COLOR_ATTACHMENT0,i,0);k(t)?A(i):t.mipmaps.length>0&&l.texParameteri(i,l.TEXTURE_MAX_LEVEL,t.mipmaps.length-1),d.unbindTexture()}e.depthBuffer&&Ce(e)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let n=0,r=t.length;n<r;n++){let r=t[n];if(k(r)&&r.mipmapsAutoUpdate===!0){let t=ee(e),n=f.get(r).__webglTexture;d.bindTexture(t,n),A(t),d.unbindTexture()}}},this.updateMultisampleRenderTarget=function(e){if(e.samples>0){if(Ee(e)===!1){let t=e.textures,n=e.width,r=e.height,i=l.COLOR_BUFFER_BIT,a=e.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT,o=f.get(e),s=t.length>1;if(s)for(let e=0;e<t.length;e++)d.bindFramebuffer(l.FRAMEBUFFER,o.__webglMultisampledFramebuffer),l.framebufferRenderbuffer(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0+e,l.RENDERBUFFER,null),d.bindFramebuffer(l.FRAMEBUFFER,o.__webglFramebuffer),l.framebufferTexture2D(l.DRAW_FRAMEBUFFER,l.COLOR_ATTACHMENT0+e,l.TEXTURE_2D,null,0);d.bindFramebuffer(l.READ_FRAMEBUFFER,o.__webglMultisampledFramebuffer),e.texture.mipmaps.length>0?d.bindFramebuffer(l.DRAW_FRAMEBUFFER,o.__webglFramebuffer[0]):d.bindFramebuffer(l.DRAW_FRAMEBUFFER,o.__webglFramebuffer);for(let c=0;c<t.length;c++){if(e.resolveDepthBuffer&&(e.depthBuffer&&(i|=l.DEPTH_BUFFER_BIT),e.stencilBuffer&&e.resolveStencilBuffer&&(i|=l.STENCIL_BUFFER_BIT)),s){l.framebufferRenderbuffer(l.READ_FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.RENDERBUFFER,o.__webglColorRenderbuffer[c]);let e=f.get(t[c]).__webglTexture;l.framebufferTexture2D(l.DRAW_FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,e,0)}l.blitFramebuffer(0,0,n,r,0,0,n,r,i,l.NEAREST),_===!0&&(we.length=0,we.push(l.COLOR_ATTACHMENT0+c),e.depthBuffer&&e.storeMultisampledDepthBuffer===!1&&we.push(a),l.invalidateFramebuffer(l.READ_FRAMEBUFFER,we))}if(d.bindFramebuffer(l.READ_FRAMEBUFFER,null),d.bindFramebuffer(l.DRAW_FRAMEBUFFER,null),s)for(let e=0;e<t.length;e++){d.bindFramebuffer(l.FRAMEBUFFER,o.__webglMultisampledFramebuffer),l.framebufferRenderbuffer(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0+e,l.RENDERBUFFER,o.__webglColorRenderbuffer[e]);let n=f.get(t[e]).__webglTexture;d.bindFramebuffer(l.FRAMEBUFFER,o.__webglFramebuffer),l.framebufferTexture2D(l.DRAW_FRAMEBUFFER,l.COLOR_ATTACHMENT0+e,l.TEXTURE_2D,n,0)}d.bindFramebuffer(l.DRAW_FRAMEBUFFER,o.__webglMultisampledFramebuffer)}else if(e.depthBuffer&&e.storeMultisampledDepthBuffer===!1&&_){let t=e.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT;l.invalidateFramebuffer(l.DRAW_FRAMEBUFFER,[t])}}},this.setupDepthRenderbuffer=Ce,this.setupFrameBufferTexture=be,this.useMultisampledRTT=Ee,this.dispose=function(){for(let e of C){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?ie(t):re(t))}C.clear(),b.clear()}}function Sc(e,t){function n(n,r=``){let i,a=_t.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var Cc=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,wc=`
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

}`,Tc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new ii(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new vi({vertexShader:Cc,fragmentShader:wc,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Fr(new li(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Ec=class extends $e{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,u=null,d=null,f=null,p=null,h=null,g=typeof XRWebGLBinding<`u`,_=new Tc,v={},b=t.getContextAttributes(),x=null,S=null,C=[],D=[],O=new W,k=null,A=null,ee=new na;ee.viewport=new Ot;let j=new na;j.viewport=new Ot;let M=[ee,j],N=new la,te=null,P=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=C[e];return t===void 0&&(t=new un,C[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=C[e];return t===void 0&&(t=new un,C[e]=t),t.getGripSpace()},this.getHand=function(e){let t=C[e];return t===void 0&&(t=new un,C[e]=t),t.getHandSpace()};function ne(e){let t=D.indexOf(e.inputSource);if(t===-1)return;let n=C[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function F(){r.removeEventListener(`select`,ne),r.removeEventListener(`selectstart`,ne),r.removeEventListener(`selectend`,ne),r.removeEventListener(`squeeze`,ne),r.removeEventListener(`squeezestart`,ne),r.removeEventListener(`squeezeend`,ne),r.removeEventListener(`end`,F),r.removeEventListener(`inputsourceschange`,re);for(let e=0;e<C.length;e++){let t=D[e];t!==null&&(D[e]=null,C[e].disconnect(t))}te=null,P=null,_.reset();for(let e in v)delete v[e];if(e.setRenderTarget(x),p=null,f=null,d=null,r=null,S=null,I.stop(),n.isPresenting=!1,e.setPixelRatio(k),e.setSize(O.width,O.height,!1),A!==null){let e=A.camera;e.fov=A.fov,e.zoom=A.zoom,e.updateProjectionMatrix(),A=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&V(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&V(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&g&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return h},this.getSession=function(){return r},this.setSession=async function(u){if(r=u,r!==null){if(x=e.getRenderTarget(),r.addEventListener(`select`,ne),r.addEventListener(`selectstart`,ne),r.addEventListener(`selectend`,ne),r.addEventListener(`squeeze`,ne),r.addEventListener(`squeezestart`,ne),r.addEventListener(`squeezeend`,ne),r.addEventListener(`end`,F),r.addEventListener(`inputsourceschange`,re),b.xrCompatible!==!0&&await t.makeXRCompatible(),k=e.getPixelRatio(),e.getSize(O),g&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;b.depth&&(o=b.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=b.stencil?E:T,a=b.stencil?y:m);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};d=this.getBinding(),f=d.createProjectionLayer(s),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),S=new At(f.textureWidth,f.textureHeight,{format:w,type:l,depthTexture:new ni(f.textureWidth,f.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:b.stencil,colorSpace:e.outputColorSpace,samples:b.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:b.antialias,alpha:!0,depth:b.depth,stencil:b.stencil,framebufferScaleFactor:i};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),S=new At(p.framebufferWidth,p.framebufferHeight,{format:w,type:l,colorSpace:e.outputColorSpace,stencilBuffer:b.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),I.setContext(r),I.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function re(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=D.indexOf(n);r>=0&&(D[r]=null,C[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=D.indexOf(n);if(r===-1){for(let e=0;e<C.length;e++)if(e>=D.length){D.push(n),r=e;break}else if(D[e]===null){D[e]=n,r=e;break}if(r===-1)break}let i=C[r];i&&i.connect(n)}}function ie(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;_.texture!==null&&(_.depthNear>0&&(t=_.depthNear),_.depthFar>0&&(n=_.depthFar)),N.near=j.near=ee.near=t,N.far=j.far=ee.far=n,(te!==N.near||P!==N.far)&&(r.updateRenderState({depthNear:N.near,depthFar:N.far}),te=N.near,P=N.far),N.layers.mask=e.layers.mask|6,ee.layers.mask=N.layers.mask&-5,j.layers.mask=N.layers.mask&-3;let i=e.parent,a=N.cameras;ie(N,i);for(let e=0;e<a.length;e++)ie(a[e],i);N.projectionMatrix.copy(ee.projectionMatrix),N.projectionMatrixInverse.copy(ee.projectionMatrixInverse),A===null&&e.isPerspectiveCamera&&(A={camera:e,fov:e.fov,zoom:e.zoom}),ae(e,N,i)};function ae(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=nt*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return N},this.getFoveation=function(){if(f!==null||p!==null)return s},this.setFoveation=function(e){s=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(N)},this.getCameraTexture=function(e){return v[e]};let oe=null;function se(t,i){if(u=i.getViewerPose(c||a),h=i,u!==null){let t=u.views;p!==null&&(e.setRenderTargetFramebuffer(S,p.framebuffer),e.setRenderTarget(S));let i=!1;t.length!==N.cameras.length&&(N.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(p!==null)a=p.getViewport(r);else{let t=d.getViewSubImage(f,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(S,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(S))}let o=M[n];o===void 0&&(o=new na,o.layers.enable(n),o.viewport=new Ot,M[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(N.matrix.copy(o.matrix),N.matrix.decompose(N.position,N.quaternion,N.scale)),i===!0&&N.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&g){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&_.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&g){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=v[n];e||(e=new ii,v[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<C.length;e++){let t=D[e],n=C[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}oe&&oe(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),h=null}let I=new wa;I.setAnimationLoop(se),this.setAnimationLoop=function(e){oe=e},this.dispose=function(){}}},Dc=new Nt,Oc=new K;Oc.set(-1,0,0,0,1,0,0,0,1);function kc(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,mi(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Dc.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Oc),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function Ac(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=h(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?V(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):V(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var jc=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Mc=null;function Nc(){return Mc===null&&(Mc=new Rr(jc,16,16,k,g),Mc.name=`DFG_LUT`,Mc.minFilter=o,Mc.magFilter=o,Mc.wrapS=t,Mc.wrapT=t,Mc.generateMipmaps=!1,Mc.needsUpdate=!0),Mc}var Pc=class{constructor(e={}){let{canvas:t=Ke(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:u=!1,powerPreference:d=`default`,failIfMajorPerformanceCaveat:p=!1,reversedDepthBuffer:h=!1,outputBufferType:b=l}=e;this.isWebGLRenderer=!0;let x;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);x=n.getContextAttributes().alpha}else x=a;let S=b,C=new Set([ee,A,O]),w=new Set([l,m,f,y,_,v]),T=new Uint32Array(4),E=new Int32Array(4),D={textures:[],min:[],max:[],resolution:[]},k=null,j=null,M=[],N=[],te=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let P=this,ne=!1,F=null,re=null,ie=null,ae=null;this._outputColorSpace=Le;let oe=0,se=0,I=null,ce=-1,le=null,ue=new Ot,de=new Ot,fe=null,pe=new q(0),me=0,he=t.width,ge=t.height,_e=1,ve=null,ye=null,be=new Ot(0,0,he,ge),xe=new Ot(0,0,he,ge),Se=!1,Ce=new Zr,we=new $r,Te=!1,Ee=!1,De=new Nt,Oe=new G,ke=new Ot,Ae={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},je=!1;function Me(){return I===null?_e:1}let L=n;function Ne(e,n){return t.getContext(e,n)}let Pe,Fe,R,Ie,z,B,Re,ze,Be,Ve,Ue,We,Ge,qe,Ye,Xe,Qe,$e,et,tt,nt,rt,U;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:u,powerPreference:d,failIfMajorPerformanceCaveat:p};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,ot,!1),t.addEventListener(`webglcontextrestored`,st,!1),t.addEventListener(`webglcontextcreationerror`,ct,!1),L===null){let t=`webgl2`;if(L=Ne(t,e),L===null)throw Ne(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}it()}catch(e){throw t.removeEventListener(`webglcontextlost`,ot,!1),t.removeEventListener(`webglcontextrestored`,st,!1),t.removeEventListener(`webglcontextcreationerror`,ct,!1),H(`WebGLRenderer: `+e.message),e}function it(){Pe=new $a(L),Pe.init(),nt=new Sc(L,Pe),Fe=new Na(L,Pe,e,nt),R=new bc(L,Pe),Fe.reversedDepthBuffer&&h&&R.buffers.depth.setReversed(!0),re=L.createFramebuffer(),ie=L.createFramebuffer(),ae=L.createFramebuffer(),Ie=new no(L),z=new ec,B=new xc(L,Pe,R,z,Fe,nt,Ie),Re=new Qa(P),ze=new Ta(L),rt=new ja(L,ze),Be=new eo(L,ze,Ie,rt),Ve=new io(L,Be,ze,rt,Ie),$e=new ro(L,Fe,B),Ye=new Pa(z),Ue=new $s(P,Re,Pe,Fe,rt,Ye),We=new kc(P,z),Ge=new ic,qe=new dc(Pe),Qe=new Aa(P,Re,R,Ve,x,s),Xe=new yc(P,Ve,Fe),U=new Ac(L,Ie,Fe,R),et=new Ma(L,Pe,Ie),tt=new to(L,Pe,Ie),Ie.programs=Ue.programs,P.capabilities=Fe,P.extensions=Pe,P.properties=z,P.renderLists=Ge,P.shadowMap=Xe,P.state=R,P.info=Ie}S!==1009&&(te=new oo(S,t.width,t.height,o,r,i));let at=new Ec(P,L);this.xr=at,this.getContext=function(){return L},this.getContextAttributes=function(){return L.getContextAttributes()},this.forceContextLoss=function(){let e=Pe.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Pe.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return _e},this.setPixelRatio=function(e){e!==void 0&&(_e=e,this.setSize(he,ge,!1))},this.getSize=function(e){return e.set(he,ge)},this.setSize=function(e,n,r=!0){at.isPresenting?V(`WebGLRenderer: Can't change size while VR device is presenting.`):(he=e,ge=n,t.width=Math.floor(e*_e),t.height=Math.floor(n*_e),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),te!==null&&te.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(he*_e,ge*_e).floor()},this.setDrawingBufferSize=function(e,n,r){he=e,ge=n,_e=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(S===1009)H(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){V(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}te.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ue)},this.getViewport=function(e){return e.copy(be)},this.setViewport=function(e,t,n,r){e.isVector4?be.set(e.x,e.y,e.z,e.w):be.set(e,t,n,r),R.viewport(ue.copy(be).multiplyScalar(Me()).round())},this.getScissor=function(e){return e.copy(xe)},this.setScissor=function(e,t,n,r){e.isVector4?xe.set(e.x,e.y,e.z,e.w):xe.set(e,t,n,r),R.scissor(de.copy(xe).multiplyScalar(Me()).round())},this.getScissorTest=function(){return Se},this.setScissorTest=function(e){R.setScissorTest(Se=e)},this.setOpaqueSort=function(e){ve=e},this.setTransparentSort=function(e){ye=e},this.getClearColor=function(e){return e.copy(Qe.getClearColor())},this.setClearColor=function(){Qe.setClearColor(...arguments)},this.getClearAlpha=function(){return Qe.getClearAlpha()},this.setClearAlpha=function(){Qe.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(I!==null){let t=I.texture.format;e=C.has(t)}if(e){let e=I.texture.type,t=w.has(e),n=Qe.getClearColor(),r=Qe.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(T[0]=i,T[1]=a,T[2]=o,T[3]=r,L.clearBufferuiv(L.COLOR,0,T)):(E[0]=i,E[1]=a,E[2]=o,E[3]=r,L.clearBufferiv(L.COLOR,0,E))}else r|=L.COLOR_BUFFER_BIT}t&&(r|=L.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=L.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&L.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),F=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,ot,!1),t.removeEventListener(`webglcontextrestored`,st,!1),t.removeEventListener(`webglcontextcreationerror`,ct,!1),Qe.dispose(),Ge.dispose(),qe.dispose(),B.dispose(),z.dispose(),Re.dispose(),Ve.dispose(),Be.dispose(),rt.dispose(),U.dispose(),Ue.dispose(),at.dispose(),at.removeEventListener(`sessionstart`,pt),at.removeEventListener(`sessionend`,mt),ht.stop()};function ot(e){e.preventDefault(),Je(`WebGLRenderer: Context Lost.`),ne=!0}function st(){Je(`WebGLRenderer: Context Restored.`),ne=!1;let e=Ie.autoReset,t=Xe.enabled,n=Xe.autoUpdate,r=Xe.needsUpdate,i=Xe.type;it(),Ie.autoReset=e,Xe.enabled=t,Xe.autoUpdate=n,Xe.needsUpdate=r,Xe.type=i}function ct(e){H(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function lt(e){let t=e.target;t.removeEventListener(`dispose`,lt),W(t)}function W(e){ut(e),z.remove(e)}function ut(e){let t=z.get(e).programs;t!==void 0&&(t.forEach(function(e){Ue.releaseProgram(e)}),e.isShaderMaterial&&Ue.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Ae);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=Dt(e,t,n,r,i);R.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Be.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;rt.setup(i,r,s,n,c);let h,g=et;if(c!==null&&(h=ze.get(c),g=tt,g.setIndex(h)),i.isMesh)r.wireframe===!0?(R.setLineWidth(r.wireframeLinewidth*Me()),g.setMode(L.LINES)):g.setMode(L.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),R.setLineWidth(e*Me()),i.isLineSegments?g.setMode(L.LINES):i.isLineLoop?g.setMode(L.LINE_LOOP):g.setMode(L.LINE_STRIP)}else i.isPoints?g.setMode(L.POINTS):i.isSprite&&g.setMode(L.TRIANGLES);if(i.isBatchedMesh){if(Pe.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?ze.get(c).bytesPerElement:1,o=z.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(L,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function dt(e,t,n,r){F!==null&&e.isNodeMaterial&&F.setObject(r,e),Te===!0&&Ye.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Ct(e,t,r),e.side=0,e.needsUpdate=!0,Ct(e,t,r),e.side=2):Ct(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),F!==null&&F.renderStart(e,t,n),j=qe.get(n),j.init(t),N.push(j),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(j.pushLight(e),e.castShadow&&j.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(j.pushLight(e),e.castShadow&&j.pushShadow(e))}),j.setupLights(),F!==null&&F.updateLights(j.state.lightsArray),Ee=this.localClippingEnabled,Te=Ye.init(this.clippingPlanes,Ee),Te===!0&&Ye.setGlobalState(this.clippingPlanes,t),F!==null&&Xe.render(j.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];dt(o,n,t,e),r.add(o)}else dt(i,n,t,e),r.add(i)}}),j=N.pop(),F!==null&&F.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=z.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Pe.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let ft=null;function K(e){ft&&ft(e)}function pt(){ht.stop()}function mt(){ht.start()}let ht=new wa;ht.setAnimationLoop(K),typeof self<`u`&&ht.setContext(self),this.setAnimationLoop=function(e){ft=e,at.setAnimationLoop(e),e===null?ht.stop():ht.start()},at.addEventListener(`sessionstart`,pt),at.addEventListener(`sessionend`,mt),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){H(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(ne===!0)return;F!==null&&F.renderStart(e,t);let n=at.enabled===!0&&at.isPresenting===!0,r=te!==null&&(I===null||n)&&te.begin(P,I);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),at.enabled===!0&&at.isPresenting===!0&&(te===null||te.isCompositing()===!1)&&(at.cameraAutoUpdate===!0&&at.updateCamera(t),t=at.getCamera()),e.isScene===!0&&e.onBeforeRender(P,e,t,I),j=qe.get(e,N.length),j.init(t),j.state.textureUnits=B.getTextureUnits(),N.push(j),De.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?we.setFromArrayCamera(t):Ce.setFromProjectionMatrix(De,He,t.reversedDepth),Ee=this.localClippingEnabled,Te=Ye.init(this.clippingPlanes,Ee),k=Ge.get(e,M.length),k.init(),M.push(k),this.info.render.frame++,at.enabled===!0&&at.isPresenting===!0){let e=P.xr.getDepthSensingMesh();e!==null&&gt(e,t,-1/0,P.sortObjects)}gt(e,t,0,P.sortObjects),k.finish(),F!==null&&F.updateLights(j.state.lightsArray),P.sortObjects===!0&&k.sort(ve,ye),je=at.enabled===!1||at.isPresenting===!1||at.hasDepthSensing()===!1,je&&Qe.addToRenderList(k,e),this.info.autoReset===!0&&this.info.reset(),Te===!0&&Ye.beginShadows();let i=j.state.shadowsArray;if(Xe.render(i,e,t),Te===!0&&Ye.endShadows(),(r&&te.hasRenderPass())===!1){let n=k.opaque,r=k.transmissive;if(j.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)yt(n,r,e,i[t]);je&&Qe.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];vt(k,e,n,n.viewport)}}else r.length>0&&yt(n,r,e,t),je&&Qe.render(e),vt(k,e,t)}I!==null&&se===0&&(B.updateMultisampleRenderTarget(I),B.updateRenderTargetMipmap(I)),r&&te.end(P),e.isScene===!0&&e.onAfterRender(P,e,t),rt.resetDefaultState(),ce=-1,le=null,N.pop(),N.length>0?(j=N[N.length-1],B.setTextureUnits(j.state.textureUnits),Te===!0&&Ye.setGlobalState(P.clippingPlanes,j.state.camera)):j=null,M.pop(),k=M.length>0?M[M.length-1]:null,F!==null&&F.renderEnd()};function gt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)j.pushLight(e),e.castShadow&&j.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?we:Ce;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&ke.setFromMatrixPosition(e.matrixWorld).applyMatrix4(De);let i=Ve.update(e),a=e.material;a.visible&&k.push(e,i,a,n,ke.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?we:Ce;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Ve.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),ke.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),ke.copy(e.boundingSphere.center)),ke.applyMatrix4(e.matrixWorld).applyMatrix4(De)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&k.push(e,i,c,n,ke.z,s,t)}}else a.visible&&k.push(e,i,a,n,ke.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)gt(i[e],t,n,r)}function vt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;j.setupLightsView(n),Te===!0&&Ye.setGlobalState(P.clippingPlanes,n),r&&R.viewport(ue.copy(r)),i.length>0&&bt(i,t,n),a.length>0&&bt(a,t,n),o.length>0&&bt(o,t,n),R.buffers.depth.setTest(!0),R.buffers.depth.setMask(!0),R.buffers.color.setMask(!0),R.setPolygonOffset(!1)}function yt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(j.state.transmissionRenderTarget[r.id]===void 0){let e=Pe.has(`EXT_color_buffer_half_float`)||Pe.has(`EXT_color_buffer_float`);j.state.transmissionRenderTarget[r.id]=new At(1,1,{generateMipmaps:!0,type:e?g:l,minFilter:c,samples:Math.max(4,Fe.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:_t.workingColorSpace})}let a=j.state.transmissionRenderTarget[r.id],o=r.viewport||ue;a.setSize(o.z*P.transmissionResolutionScale,o.w*P.transmissionResolutionScale);let s=P.getRenderTarget(),u=P.getActiveCubeFace(),d=P.getActiveMipmapLevel();P.setRenderTarget(a),P.getClearColor(pe),me=P.getClearAlpha(),me<1&&P.setClearColor(0xffffff,.5),P.clear(),je&&Qe.render(n);let f=P.toneMapping;P.toneMapping=0;let p=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),j.setupLightsView(r),Te===!0&&Ye.setGlobalState(P.clippingPlanes,r),bt(e,n,r),B.updateMultisampleRenderTarget(a),B.updateRenderTargetMipmap(a),Pe.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,xt(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(B.updateMultisampleRenderTarget(a),B.updateRenderTargetMipmap(a))}P.setRenderTarget(s,u,d),P.setClearColor(pe,me),p!==void 0&&(r.viewport=p),P.toneMapping=f}function bt(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&xt(o,t,n,s,l,c)}}function xt(e,t,n,r,i,a){F!==null&&i.isNodeMaterial&&F.setObject(e,i),e.onBeforeRender(P,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(P,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,P.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,P.renderBufferDirect(n,t,r,i,e,a),i.side=2):P.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(P,t,n,r,i,a)}function St(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Ct(e,t,n){t.isScene!==!0&&(t=Ae);let r=z.get(e),i=j.state.lights,a=j.state.shadowsArray,o=i.state.version,s=Ue.getParameters(e,i.state,a,t,n,j.state.lightProbeGridArray),c=Ue.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Re.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,lt),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return Et(e,s),d}else s.uniforms=Ue.getUniforms(e),F!==null&&e.isNodeMaterial&&F.build(e,n,s),e.onBeforeCompile(s,P),d=Ue.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Ye.uniform),Et(e,s),r.needsLights=jt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=St(j.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function wt(e,t,n,r,i){let a=z.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Ct(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Tt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=gs.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function Et(e,t){let n=z.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function Dt(e,t,n,r,i){t.isScene!==!0&&(t=Ae),B.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=I===null?P.outputColorSpace:I.isXRRenderTarget===!0?I.texture.colorSpace:_t.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Re.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(I===null||I.isXRRenderTarget===!0)&&(h=P.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=z.get(r),y=j.state.lights;if(Te===!0&&(Ee===!0||e!==le)){let t=e===le&&r.id===ce;Ye.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Ye.numPlanes||v.numIntersection!==Ye.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===St(j.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;(b===!0||x===!0)&&(S=x===!0?wt(r,t,i,s,h):Ct(r,t,i),F&&r.isNodeMaterial&&F.onUpdateProgram(r,S,v));let C=!1,w=!1,T=!1,E=S.getUniforms(),O=v.uniforms;if(R.useProgram(S.program)&&(C=!0,w=!0,T=!0),r.id!==ce&&(ce=r.id,w=!0),C||le!==e){R.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),E.setValue(L,`projectionMatrix`,e.projectionMatrix),E.setValue(L,`viewMatrix`,e.matrixWorldInverse);let t=E.map.cameraPosition;t!==void 0&&t.setValue(L,Oe.setFromMatrixPosition(e.matrixWorld)),Fe.logarithmicDepthBuffer&&E.setValue(L,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&E.setValue(L,`isOrthographic`,e.isOrthographicCamera===!0),le!==e&&(le=e,w=!0,T=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&E.setValue(L,`sunShadowMap`,y.state.sunShadowMap,B),y.state.directionalShadowMap.length>0&&E.setValue(L,`directionalShadowMap`,y.state.directionalShadowMap,B),y.state.spotShadowMap.length>0&&E.setValue(L,`spotShadowMap`,y.state.spotShadowMap,B),y.state.pointShadowMap.length>0&&E.setValue(L,`pointShadowMap`,y.state.pointShadowMap,B)),i.isSkinnedMesh){E.setOptional(L,i,`bindMatrix`),E.setOptional(L,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),E.setValue(L,`boneTexture`,e.boneTexture,B))}i.isBatchedMesh&&(E.setOptional(L,i,`batchingTexture`),E.setValue(L,`batchingTexture`,i._matricesTexture,B),E.setOptional(L,i,`batchingIdTexture`),E.setValue(L,`batchingIdTexture`,i._indirectTexture,B),E.setOptional(L,i,`batchingColorTexture`),i._colorsTexture!==null&&E.setValue(L,`batchingColorTexture`,i._colorsTexture,B));let k=n.morphAttributes;if((k.position!==void 0||k.normal!==void 0||k.color!==void 0)&&$e.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,E.setValue(L,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(O.envMapIntensity.value=t.environmentIntensity),O.dfgLUT!==void 0&&(O.dfgLUT.value=Nc()),w){if(E.setValue(L,`toneMappingExposure`,P.toneMappingExposure),v.needsLights&&kt(O,T),a&&r.fog===!0&&We.refreshFogUniforms(O,a),We.refreshMaterialUniforms(O,r,_e,ge,j.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=D,t=0;for(let n of j.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;O.probesSH.value=e.textures,O.probesMin.value=e.min,O.probesMax.value=e.max,O.probesResolution.value=e.resolution}gs.upload(L,Tt(v),O,B)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(gs.upload(L,Tt(v),O,B),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&E.setValue(L,`center`,i.center),E.setValue(L,`modelViewMatrix`,i.modelViewMatrix),E.setValue(L,`normalMatrix`,i.normalMatrix),E.setValue(L,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];U.update(n,S),U.bind(n,S)}}return S}function kt(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function jt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return oe},this.getActiveMipmapLevel=function(){return se},this.getRenderTarget=function(){return I},this.setRenderTargetTextures=function(e,t,n){let r=z.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),z.get(e.texture).__webglTexture=t,z.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=z.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){I=e,oe=t,se=n;let r=null,i=!1,a=!1;if(e){let o=z.get(e);if(o.__useDefaultFramebuffer!==void 0){R.bindFramebuffer(L.FRAMEBUFFER,o.__webglFramebuffer),ue.copy(e.viewport),de.copy(e.scissor),fe=e.scissorTest,R.viewport(ue),R.scissor(de),R.setScissorTest(fe),ce=-1;return}if(o.__webglFramebuffer===void 0)B.setupRenderTarget(e);else if(o.__hasExternalTextures)B.rebindTextures(e,z.get(e.texture).__webglTexture,z.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&z.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);B.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=z.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&B.useMultisampledRTT(e)===!1?z.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ue.copy(e.viewport),de.copy(e.scissor),fe=e.scissorTest}else ue.copy(be).multiplyScalar(_e).floor(),de.copy(xe).multiplyScalar(_e).floor(),fe=Se;if(n!==0&&(r=re),R.bindFramebuffer(L.FRAMEBUFFER,r)&&R.drawBuffers(e,r),R.viewport(ue),R.scissor(de),R.setScissorTest(fe),i){let r=z.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=z.get(e.textures[t]);L.framebufferTextureLayer(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=z.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,t.__webglTexture,n)}ce=-1};function Mt(e){let t=z.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Fe.textureFormatReadable(e.format),t.__typeReadable=Fe.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){H(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=z.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){R.bindFramebuffer(L.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s);let u=Mt(o);if(u.__formatReadable===!1){H(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){H(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&L.readPixels(t,n,r,i,nt.convert(c),nt.convert(l),a)}finally{let e=I===null?null:z.get(I).__webglFramebuffer;R.bindFramebuffer(L.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=z.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){R.bindFramebuffer(L.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s);let d=Mt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=L.createBuffer();L.bindBuffer(L.PIXEL_PACK_BUFFER,f),L.bufferData(L.PIXEL_PACK_BUFFER,a.byteLength,L.STREAM_READ),L.readPixels(t,n,r,i,nt.convert(l),nt.convert(u),0),L.bindBuffer(L.PIXEL_PACK_BUFFER,null);let p=I===null?null:z.get(I).__webglFramebuffer;R.bindFramebuffer(L.FRAMEBUFFER,p);let m=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0);return L.flush(),await Ze(L,m,4),L.bindBuffer(L.PIXEL_PACK_BUFFER,f),L.getBufferSubData(L.PIXEL_PACK_BUFFER,0,a),L.bindBuffer(L.PIXEL_PACK_BUFFER,null),L.deleteBuffer(f),L.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;B.setTexture2D(e,0),L.copyTexSubImage2D(L.TEXTURE_2D,n,0,0,o,s,i,a),R.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=nt.convert(t.format),_=nt.convert(t.type),v;t.isData3DTexture?(B.setTexture3D(t,0),v=L.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(B.setTexture2DArray(t,0),v=L.TEXTURE_2D_ARRAY):(B.setTexture2D(t,0),v=L.TEXTURE_2D),R.activeTexture(L.TEXTURE0),R.pixelStorei(L.UNPACK_FLIP_Y_WEBGL,t.flipY),R.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),R.pixelStorei(L.UNPACK_ALIGNMENT,t.unpackAlignment);let y=R.getParameter(L.UNPACK_ROW_LENGTH),b=R.getParameter(L.UNPACK_IMAGE_HEIGHT),x=R.getParameter(L.UNPACK_SKIP_PIXELS),S=R.getParameter(L.UNPACK_SKIP_ROWS),C=R.getParameter(L.UNPACK_SKIP_IMAGES);R.pixelStorei(L.UNPACK_ROW_LENGTH,h.width),R.pixelStorei(L.UNPACK_IMAGE_HEIGHT,h.height),R.pixelStorei(L.UNPACK_SKIP_PIXELS,l),R.pixelStorei(L.UNPACK_SKIP_ROWS,u),R.pixelStorei(L.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=z.get(e),r=z.get(t),h=z.get(n.__renderTarget),g=z.get(r.__renderTarget);R.bindFramebuffer(L.READ_FRAMEBUFFER,h.__webglFramebuffer),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,z.get(e).__webglTexture,i,d+n),L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,z.get(t).__webglTexture,a,m+n)),L.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,L.DEPTH_BUFFER_BIT,L.NEAREST);R.bindFramebuffer(L.READ_FRAMEBUFFER,null),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||z.has(e)){let n=z.get(e),r=z.get(t);R.bindFramebuffer(L.READ_FRAMEBUFFER,ie),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,ae);for(let e=0;e<c;e++)w?L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):L.framebufferTexture2D(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,n.__webglTexture,i),T?L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):L.framebufferTexture2D(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,r.__webglTexture,a),i===0?T?L.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):L.copyTexSubImage2D(v,a,f,p,l,u,o,s):L.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,L.COLOR_BUFFER_BIT,L.NEAREST);R.bindFramebuffer(L.READ_FRAMEBUFFER,null),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?L.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?L.compressedTexSubImage2D(L.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h);R.pixelStorei(L.UNPACK_ROW_LENGTH,y),R.pixelStorei(L.UNPACK_IMAGE_HEIGHT,b),R.pixelStorei(L.UNPACK_SKIP_PIXELS,x),R.pixelStorei(L.UNPACK_SKIP_ROWS,S),R.pixelStorei(L.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&L.generateMipmap(v),R.unbindTexture()},this.initRenderTarget=function(e){z.get(e).__webglFramebuffer===void 0&&B.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?B.setTextureCube(e,0):e.isData3DTexture?B.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?B.setTexture2DArray(e,0):B.setTexture2D(e,0),R.unbindTexture()},this.resetState=function(){oe=0,se=0,I=null,R.reset(),rt.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return He}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=_t._getDrawingBufferColorSpace(e),t.unpackColorSpace=_t._getUnpackColorSpace()}},Fc=1/120,Ic=[.42,.78,.46],Lc={red:0xe5231b,white:0xf4f6f8,panel:0xe3e7eb,concrete:0xc9ced4,gray:9278878,dark:2764598,metal:0xaab2ba,glass:6269148,skyZenith:3112928,skyHorizon:0xcfe6f7,haze:0xcfe2f1},Rc={sensitivity:1,reduceMotion:!1,volume:.7,bloom:!0},zc={settings:`rooftop-flow.settings.v1`,bestTime:`rooftop-flow.best-ms.v1`},Bc=.0022,Vc={radius:.3,standHeight:1.8,slideHeight:.9,standEyeHeight:1.62,slideEyeHeight:.7,vaultEyeHeight:.6,eyeHeightLerp:20,stepHeight:.32,stepSmoothLerp:13,walkSpeed:5.2,sprintSpeed:8.6,crouchSpeed:2.6,groundAccel:46,sprintAccel:20,groundFriction:38,overspeedDecay:3.5,landingGraceTime:.12,landingGraceFriction:.2,hardLandingSpeed:15,hardLandingMaxSpeed:26,hardLandingScrub:.4,gravity:26,fallGravityScale:1.2,terminalSpeed:55,airAccel:9,airBrakeScale:.5,airMaxSpeed:5.2,jumpSpeed:8.3,jumpCutFactor:.45,coyoteTime:.12,jumpBufferTime:.13,slideMinStartSpeed:4.4,slideBoost:1.6,slideMaxSpeed:11.5,slideBoostCooldown:1.2,slideFriction:5.5,slideEndSpeed:3.2,slideMaxTime:1.5,slideMinTime:.3,slideSteer:1.1,slideCooldown:.25,wallRunMinSpeed:4.8,wallRunSpeed:8.4,wallRunAccel:12,wallRunReach:1.35,wallRunAngledReach:.45,wallRunHugSpeed:6,wallRunMinGroundClearance:.55,wallRunMaxTime:1.8,wallRunGravityScale:.12,wallRunEntryLift:2.4,wallJumpPush:4.6,wallJumpUp:7.6,wallRunDetachPush:1.2,wallRunReattachDelay:.3,wallRunMaxChain:3,vaultMinHeight:.35,vaultMaxHeight:1.3,vaultReach:1.15,vaultMaxDepth:1.8,vaultTime:.6,vaultExitSpeed:6,vaultRiseSpeed:8,vaultClearance:.06,interactBufferTime:.4,mantleMaxHeight:2.25,mantleMinHeight:.3,mantleReach:.5,mantleContactReach:.12,mantleMinTime:.26,mantleMaxTime:.52,mantleExitSpeed:3.6,strideBase:.9,stridePerSpeed:.13},Hc=(e,t,n)=>e<t?t:e>n?n:e,Uc=e=>Hc(e,0,1),Wc=(e,t,n)=>e+(t-e)*n,Gc=(e,t)=>e+Math.random()*(t-e),Kc=(e,t)=>Number.isFinite(e)?e:t,qc=1.7,Jc=1.25,Yc=1.4,Xc=.72,Zc=.6,Qc=.04,$c=.07,el=.22,tl=4.5,nl=1.5,rl=72,il=.3,al=.12,ol=.08,sl=.16,cl=.2,ll=.035;function ul(e,t,n){let r=Math.max(1,Math.floor(t*e.sampleRate)),i=e.createBuffer(n,r,e.sampleRate);for(let e=0;e<n;e++){let t=i.getChannelData(e);for(let e=0;e<r;e++)t[e]=Math.random()*2-1}return i}function dl(e,t,n){let r=Math.max(1,Math.floor(t*e.sampleRate)),i=e.createBuffer(n,r,e.sampleRate),a=new Float32Array(r);for(let e=0;e<n;e++){let t=i.getChannelData(e);for(let e=0;e<r;e++)a[e]=Math.random()*2-1;let n=0,o=0,s=0,c=0;for(let e=0;e<2;e++)for(let i=0;i<r;i++){let r=a[i];n=.99765*n+r*.099046,o=.963*o+r*.2965164,s=.57*s+r*1.0526913;let l=n+o+s+r*.1848;if(e===1){t[i]=l;let e=Math.abs(l);e>c&&(c=e)}}let l=c>0?.95/c:1;for(let e=0;e<r;e++)t[e]=t[e]*l}return i}function fl(e,t){let n=Math.max(1,Math.floor(t*e.sampleRate)),r=e.createBuffer(1,n,e.sampleRate),i=r.getChannelData(0),a=new Float32Array(n);for(let e=0;e<n;e++)a[e]=Math.random()*2-1;let o=1-Math.exp(-2*Math.PI*28/e.sampleRate),s=0,c=0,l=0;for(let e=0;e<2;e++)for(let t=0;t<n;t++)if(s+=(a[t]-s)*o,c+=(s-c)*o,e===1){i[t]=c;let e=Math.abs(c);e>l&&(l=e)}let u=l>0?1/l:1;for(let e=0;e<n;e++)i[e]=i[e]*u;return r}function pl(){let e=2049,t=new Float32Array(e),n=.32000000000000006;for(let r=0;r<e;r++){let e=r/2048*2-1,i=Math.abs(e),a=i<=Zc?i:Zc+n*Math.tanh((i-Zc)/n);t[r]=Math.sign(e)*a}return t}var ml=class{context;masterGain;compressor;makeupTrim;softClip;sfxBus;loopBus;uiBus;loopFade;burstNoise;loopSources=[];loopNodes=[];bedGain;windLowpass;windGain;windAirBandpass;windAirGain;slideBandpass;slideLowpass;slideGain;slideRumbleGain;brushGain;brushPanner;activeVoices=new Set;paused=!1;disposed=!1;windIntensity=0;lastWallSide=1;lastRespawnTime=-1/0;lastHoverTime=-1/0;constructor(e,t=e.destination,n=1){this.context=e,this.masterGain=e.createGain(),this.masterGain.gain.value=Uc(Kc(n,1)),this.compressor=e.createDynamicsCompressor(),this.compressor.threshold.value=-12,this.compressor.knee.value=10,this.compressor.ratio.value=3,this.compressor.attack.value=.005,this.compressor.release.value=.18,this.makeupTrim=e.createGain(),this.makeupTrim.gain.value=Xc,this.softClip=e.createWaveShaper(),this.softClip.curve=pl(),this.softClip.oversample=`none`,this.masterGain.connect(this.compressor),this.compressor.connect(this.makeupTrim),this.makeupTrim.connect(this.softClip),this.softClip.connect(t),this.sfxBus=e.createGain(),this.sfxBus.gain.value=qc,this.sfxBus.connect(this.masterGain),this.uiBus=e.createGain(),this.uiBus.gain.value=Yc,this.uiBus.connect(this.masterGain),this.loopFade=e.createGain(),this.loopFade.gain.value=0,this.loopFade.connect(this.masterGain),this.loopBus=e.createGain(),this.loopBus.gain.value=Jc,this.loopBus.connect(this.loopFade),this.burstNoise=ul(e,1.5,1);let r=ul(e,2,2),i=dl(e,3.5,2),a=this.startLoop(i,.82),o=this.createFilter(`lowpass`,850,.5),s=this.createFilter(`highpass`,110,.5);this.bedGain=e.createGain(),this.bedGain.gain.value=ol,a.connect(o),o.connect(s),s.connect(this.bedGain),this.bedGain.connect(this.loopBus);let c=this.startLoop(i,1),l=this.createFilter(`highpass`,170,.5);this.windLowpass=this.createFilter(`lowpass`,250,.6),this.windGain=e.createGain(),this.windGain.gain.value=0,c.connect(l),l.connect(this.windLowpass),this.windLowpass.connect(this.windGain),this.windGain.connect(this.loopBus);let u=this.startLoop(r,1);this.windAirBandpass=this.createFilter(`bandpass`,1400,.7);let d=this.createFilter(`lowpass`,5200,.5);this.windAirGain=e.createGain(),this.windAirGain.gain.value=0,u.connect(this.windAirBandpass),this.windAirBandpass.connect(d),d.connect(this.windAirGain),this.windAirGain.connect(this.loopBus);let f=this.startLoop(fl(e,3),1),p=e.createGain();p.gain.value=.55,f.connect(p),this.loopNodes.push(p);let m=this.startLoop(r,.93),h=this.createFilter(`highpass`,320,.5);this.slideBandpass=this.createFilter(`bandpass`,1200,.8),this.slideLowpass=this.createFilter(`lowpass`,2800,.5);let g=e.createGain();g.gain.value=.7,p.connect(g.gain),this.slideGain=e.createGain(),this.slideGain.gain.value=0,m.connect(h),h.connect(this.slideBandpass),this.slideBandpass.connect(this.slideLowpass),this.slideLowpass.connect(g),g.connect(this.slideGain),this.slideGain.connect(this.loopBus);let _=this.createFilter(`lowpass`,240,.6);this.slideRumbleGain=e.createGain(),this.slideRumbleGain.gain.value=0,c.connect(_),_.connect(this.slideRumbleGain),this.slideRumbleGain.connect(this.loopBus);let v=this.createFilter(`bandpass`,2200,.7),y=this.createFilter(`highpass`,900,.5),b=this.createFilter(`lowpass`,5200,.5),x=e.createGain();x.gain.value=.8,p.connect(x.gain),this.brushGain=e.createGain(),this.brushGain.gain.value=0,m.connect(v),v.connect(y),y.connect(b),b.connect(x),x.connect(this.brushGain),typeof e.createStereoPanner==`function`?(this.brushPanner=e.createStereoPanner(),this.brushGain.connect(this.brushPanner),this.brushPanner.connect(this.loopBus)):(this.brushPanner=null,this.brushGain.connect(this.loopBus)),this.loopNodes.push(this.bedGain,this.windGain,this.windAirGain,g,this.slideGain,this.slideRumbleGain,x,this.brushGain),this.brushPanner&&this.loopNodes.push(this.brushPanner),this.loopFade.gain.setTargetAtTime(1,e.currentTime,el)}get activeVoiceCount(){return this.activeVoices.size}setVolume(e){if(this.disposed)return;let t=Uc(Kc(e,0));this.steer(this.masterGain.gain,t,Qc,this.context.currentTime)}setPaused(e){this.disposed||e===this.paused||(this.paused=e,this.steer(this.loopFade.gain,+!e,e?$c:el,this.context.currentTime))}update(e,t){if(this.disposed||this.paused)return;let n=this.context.currentTime,r=Hc(Kc(e,0),0,.1),i=Kc(Math.hypot(t.velocity.x,t.velocity.y,t.velocity.z),0),a=Uc((i-1.2)/(Vc.sprintSpeed-1.2)),o=Uc((i-Vc.sprintSpeed)/22),s=.6*a**1.7+.4*o**.8,c=s>this.windIntensity?.3:.55;this.windIntensity+=(s-this.windIntensity)*(1-Math.exp(-r/c));let l=this.windIntensity,u=1+.09*Math.sin(n*.83)+.06*Math.sin(n*2.17+1.7)+.05*Math.sin(n*.31+.6),d=(.008+.5*l**1.25)*u,f=320+2400*l;this.steerWithFailSafe(this.windGain.gain,d,.09,n),this.steer(this.windLowpass.frequency,f,.09,n);let p=.2*Uc((l-.2)/.8)**1.4*u;this.steerWithFailSafe(this.windAirGain.gain,p,.09,n),this.steer(this.windAirBandpass.frequency,1300+1900*l,.12,n),this.steer(this.bedGain.gain,ol*(.7+.3*u),.4,n);let m=Math.max(0,Kc(t.speed,0)),h=t.state===`slide`,g=Uc(m/Vc.slideMaxSpeed),_=h?.055+.27*g**1.3:0,v=h?.035:.05;if(this.steerWithFailSafe(this.slideGain.gain,_,v,n),this.steerWithFailSafe(this.slideRumbleGain.gain,_*.25,v,n),h){let e=750+1500*g;this.steer(this.slideBandpass.frequency,e,.06,n),this.steer(this.slideLowpass.frequency,e*2.4,.06,n)}let y=t.state===`wallrun`,b=y?.04+.065*Uc(m/Vc.wallRunSpeed):0;this.steerWithFailSafe(this.brushGain.gain,b,y?.05:.07,n),y&&t.wallSide!==0&&(this.lastWallSide=t.wallSide,this.brushPanner&&this.steer(this.brushPanner.pan,t.wallSide*.45,.04,n))}handlePlayerEvent(e,t){if(!this.disposed)switch(e.type){case`footstep`:this.playFootstep(e.surface,e.foot,t);break;case`jump`:this.playJump(e.kind,t);break;case`land`:this.playLand(e.impactSpeed);break;case`slideStart`:this.playSlideOnset();break;case`slideEnd`:this.releaseSlide();break;case`wallrunStart`:this.lastWallSide=e.side,this.playWallContact(e.side);break;case`wallrunEnd`:break;case`vaultStart`:this.playVault();break;case`vaultEnd`:t.grounded&&this.playFootTap(.3,.7,0);break;case`mantleStart`:this.playMantle(e.height);break;case`mantleEnd`:this.playFootTap(.25,.7,0);break;case`respawn`:this.windIntensity*=.25,this.playRespawn()}}playFootstep(e,t,n){let r=t===0?-.16:sl;if(e===`wall`){this.playWallStep(r);return}let i=Uc((Math.max(0,Kc(n.speed,0))-3.5)/(Vc.sprintSpeed-3.5));n.sprinting&&(i=Math.max(i,.7));let a=1;n.state===`crouch`&&(i=0,a=.6),this.playFootTap(i,a,r)}playFootTap(e,t,n){let r=t*Gc(.82,1.1),i=Gc(.9,1.1);this.tone({frequency:Wc(92,112,e)*i,frequencyEnd:Wc(52,60,e)*i,glideTime:.06,peak:Wc(.055,.12,e)*r,attack:.004,decay:Wc(.06,.075,e),pan:n*.5}),this.noiseBurst({filter:`bandpass`,frequency:Wc(800,1500,e)*i,q:.8,damping:Wc(1700,3600,e)*i,peak:Wc(.36,.58,e)*r,attack:.002,decay:Wc(.06,.05,e),pan:n}),this.noiseBurst({delay:Wc(.022,.012,e),filter:`highpass`,frequency:Wc(2600,3400,e)*i,q:.5,peak:Wc(.03,.1,e)*r,attack:.004,decay:.07,pan:n})}playWallStep(e){let t=Gc(.88,1.12),n=Gc(.8,1.1),r=Hc(this.lastWallSide*.3+e*.5,-1,1);this.noiseBurst({filter:`bandpass`,frequency:2500*t,frequencyEnd:1500*t,sweepTime:.07,q:1.1,peak:.3*n,attack:.003,decay:.075,pan:r}),this.tone({frequency:175*t,frequencyEnd:120*t,glideTime:.04,peak:.05*n,attack:.003,decay:.045,pan:r})}playJump(e,t){let n=Gc(.94,1.06);if(e===`wall`){let e=t.wallSide===0?this.lastWallSide:t.wallSide;this.noiseBurst({filter:`bandpass`,frequency:2100*n,frequencyEnd:1100*n,sweepTime:.08,q:1,peak:.36,attack:.003,decay:.09,pan:e*.35}),this.tone({frequency:150*n,frequencyEnd:85,glideTime:.06,peak:.1,attack:.004,decay:.07,pan:e*.2}),this.noiseBurst({delay:.015,filter:`bandpass`,frequency:800*n,frequencyEnd:2100*n,sweepTime:.2,q:.9,peak:.28,attack:.05,decay:.2,pan:-e*.2})}else e===`slide`?(this.noiseBurst({filter:`bandpass`,frequency:1500*n,frequencyEnd:700*n,sweepTime:.09,q:.8,peak:.3,attack:.004,decay:.1}),this.tone({frequency:115*n,frequencyEnd:65,glideTime:.07,peak:.1,attack:.005,decay:.075}),this.noiseBurst({delay:.02,filter:`bandpass`,frequency:420*n,frequencyEnd:1500*n,sweepTime:.26,q:.9,peak:.3,attack:.07,decay:.22})):(this.noiseBurst({filter:`bandpass`,frequency:620*n,q:.7,damping:1800,peak:.4,attack:.003,decay:.07}),this.tone({frequency:135*n,frequencyEnd:78,glideTime:.06,peak:.1,attack:.004,decay:.07}),this.noiseBurst({delay:.01,filter:`bandpass`,frequency:520*n,frequencyEnd:1400*n,sweepTime:.2,q:.9,peak:.3,attack:.045,decay:.18}))}playLand(e){let t=Uc((Kc(e,0)-1.5)/18)**1.15,n=Gc(.94,1.06);this.tone({frequency:Wc(108,84,t)*n,frequencyEnd:Wc(62,38,t),glideTime:Wc(.06,.11,t),peak:Wc(.05,.62,t),attack:.004,decay:Wc(.07,.21,t)}),this.noiseBurst({filter:`lowpass`,frequency:Wc(300,520,t),q:.5,peak:Wc(.05,.5,t),attack:.003,decay:Wc(.05,.13,t)}),this.noiseBurst({delay:.012,filter:`bandpass`,frequency:Wc(1e3,1650,t)*n,q:.7,damping:5e3,peak:Wc(.1,.5,t),attack:.004,decay:Wc(.05,.11,t)}),t>.5&&this.noiseBurst({delay:.07,filter:`bandpass`,frequency:1250*n,q:.7,peak:.18*t,attack:.005,decay:.08,pan:Gc(-.2,.2)})}playSlideOnset(){let e=Gc(.94,1.06);this.noiseBurst({filter:`bandpass`,frequency:2300*e,frequencyEnd:1e3*e,sweepTime:.14,q:.8,peak:.34,attack:.008,decay:.16}),this.tone({frequency:96*e,frequencyEnd:55,glideTime:.08,peak:.15,attack:.005,decay:.09}),this.noiseBurst({filter:`lowpass`,frequency:320,q:.5,peak:.16,attack:.004,decay:.08})}releaseSlide(){let e=this.context.currentTime;this.steer(this.slideGain.gain,0,.045,e),this.steer(this.slideRumbleGain.gain,0,.045,e)}playWallContact(e){let t=Gc(.92,1.08);this.noiseBurst({filter:`bandpass`,frequency:1900*t,q:1,peak:.26,attack:.003,decay:.06,pan:e*.35}),this.tone({frequency:150*t,frequencyEnd:100,glideTime:.04,peak:.06,attack:.003,decay:.05,pan:e*.3})}playVault(){let e=Gc(.93,1.07);this.playHandSlap(0,.42,e,Gc(-.1,.1)),this.noiseBurst({delay:.02,filter:`bandpass`,frequency:600*e,frequencyEnd:1500*e,sweepTime:.18,q:.9,peak:.19,attack:.05,decay:.18})}playMantle(e){let t=Uc((Kc(e,1)-Vc.mantleMinHeight)/(Vc.mantleMaxHeight-Vc.mantleMinHeight)),n=Gc(.93,1.07);this.playHandSlap(0,Wc(.3,.4,t),n,-.25),this.playHandSlap(Gc(.03,.05),Wc(.26,.36,t),n*1.06,.25),this.noiseBurst({delay:.04,filter:`bandpass`,frequency:480*n,frequencyEnd:1150*n,sweepTime:Wc(.18,.34,t),q:.9,peak:Wc(.13,.19,t),attack:Wc(.06,.1,t),decay:Wc(.16,.3,t)}),t>.35&&this.noiseBurst({delay:.1,filter:`bandpass`,frequency:2300*n,frequencyEnd:1400*n,sweepTime:.09,q:1,peak:.17*t,attack:.006,decay:.09})}playHandSlap(e,t,n,r){this.noiseBurst({delay:e,filter:`bandpass`,frequency:1550*n,q:.9,damping:4200,peak:t,attack:.002,decay:.045,pan:r}),this.tone({delay:e,frequency:185*n,frequencyEnd:120*n,glideTime:.04,peak:t*.22,attack:.003,decay:.05,pan:r})}playCheckpoint(){this.disposed||(this.chimeNote(659.26,0,.17,.5,-.12),this.chimeNote(987.77,.12,.19,.85,.12))}playFinish(){if(this.disposed)return;let e=[587.33,739.99,880,1174.66],t=.085;e.forEach((e,n)=>{this.chimeNote(e,n*t,.13,.75,n%2==0?-.2:.2)});let n=e.length*t+.05;this.chimeNote(1479.98,n,.14,1.2,0),[293.66,440,739.99].forEach((e,t)=>{this.tone({delay:.06,wave:`triangle`,frequency:e,peak:.075,attack:.32,decay:1,pan:(t-1)*.3,bus:this.uiBus})}),this.tone({delay:n,frequency:146.83,peak:.1,attack:.03,decay:.9,bus:this.uiBus})}playRespawn(){if(this.disposed)return;let e=this.context.currentTime;e-this.lastRespawnTime<cl||(this.lastRespawnTime=e,this.noiseBurst({filter:`bandpass`,frequency:2400,frequencyEnd:340,sweepTime:.42,q:1.1,peak:.3,attack:.07,decay:.4,bus:this.uiBus}),this.tone({frequency:470,frequencyEnd:170,glideTime:.36,peak:.05,attack:.04,decay:.32,bus:this.uiBus}))}playUi(e){if(this.disposed)return;let t=this.context.currentTime;if(e===`hover`){if(t-this.lastHoverTime<ll)return;this.lastHoverTime=t,this.tone({frequency:2050,peak:.055,attack:.002,decay:.03,bus:this.uiBus})}else this.tone({frequency:1250,frequencyEnd:880,glideTime:.04,peak:.08,attack:.002,decay:.055,bus:this.uiBus}),this.noiseBurst({filter:`highpass`,frequency:3200,q:.5,peak:.05,attack:.001,decay:.018,bus:this.uiBus})}chimeNote(e,t,n,r,i){this.tone({delay:t,frequency:e,peak:n,attack:.006,decay:r,pan:i,bus:this.uiBus}),this.tone({delay:t,frequency:e*2,peak:n*.26,attack:.004,decay:r*.55,pan:i,bus:this.uiBus}),this.tone({delay:t,frequency:e*3.01,peak:n*.07,attack:.003,decay:r*.3,pan:i,bus:this.uiBus})}noiseBurst(e){if(this.activeVoices.size>=rl)return;let t=this.context,n=t.currentTime+(e.delay??0),r=e.attack+e.decay*nl,i=t.createBufferSource();i.buffer=this.burstNoise,i.loop=!0;let a=t.createBiquadFilter();a.type=e.filter,a.Q.value=e.q??.8,a.frequency.value=e.frequency,e.frequencyEnd!==void 0&&(a.frequency.setValueAtTime(e.frequency,n),a.frequency.exponentialRampToValueAtTime(Math.max(20,e.frequencyEnd),n+(e.sweepTime??r)));let o=t.createGain();this.shapeEnvelope(o.gain,n,e.peak,e.attack,e.decay);let s=[a,o];if(i.connect(a),e.damping!==void 0){let n=t.createBiquadFilter();n.type=`lowpass`,n.Q.value=.6,n.frequency.value=e.damping,a.connect(n),n.connect(o),s.push(n)}else a.connect(o);let c=this.connectToBus(o,e.bus??this.sfxBus,e.pan??0);c&&s.push(c),i.start(n,Math.random()*(this.burstNoise.duration-.05)),i.stop(n+r),this.trackVoice(i,s)}tone(e){if(this.activeVoices.size>=rl)return;let t=this.context,n=t.currentTime+(e.delay??0),r=e.attack+e.decay*nl,i=t.createOscillator();i.type=e.wave??`sine`,i.frequency.value=e.frequency,e.frequencyEnd!==void 0&&(i.frequency.setValueAtTime(e.frequency,n),i.frequency.exponentialRampToValueAtTime(Math.max(20,e.frequencyEnd),n+(e.glideTime??r)));let a=t.createGain();this.shapeEnvelope(a.gain,n,e.peak,e.attack,e.decay),i.connect(a);let o=this.connectToBus(a,e.bus??this.sfxBus,e.pan??0);i.start(n),i.stop(n+r),this.trackVoice(i,o?[a,o]:[a])}shapeEnvelope(e,t,n,r,i){e.value=0,e.setValueAtTime(0,t),e.linearRampToValueAtTime(n,t+r),e.setTargetAtTime(0,t+r,i/tl)}connectToBus(e,t,n){if(n!==0&&typeof this.context.createStereoPanner==`function`){let r=this.context.createStereoPanner();return r.pan.value=Hc(n,-1,1),e.connect(r),r.connect(t),r}return e.connect(t),null}trackVoice(e,t){this.activeVoices.add(e),e.onended=()=>{e.onended=null,this.activeVoices.delete(e),e.disconnect();for(let e of t)e.disconnect()}}createFilter(e,t,n){let r=this.context.createBiquadFilter();return r.type=e,r.frequency.value=t,r.Q.value=n,this.loopNodes.push(r),r}startLoop(e,t){let n=this.context.createBufferSource();return n.buffer=e,n.loop=!0,n.playbackRate.value=t,n.start(0,Math.random()*e.duration*.9),this.loopSources.push(n),n}steer(e,t,n,r){e.cancelScheduledValues(r),e.setTargetAtTime(t,r,n)}steerWithFailSafe(e,t,n,r){this.steer(e,t,n,r),e.setTargetAtTime(0,r+il,al)}dispose(){if(!this.disposed){this.disposed=!0;for(let e of this.activeVoices){e.onended=null;try{e.stop()}catch{}e.disconnect()}this.activeVoices.clear();for(let e of this.loopSources){try{e.stop()}catch{}e.disconnect()}this.loopSources.length=0;for(let e of this.loopNodes)e.disconnect();this.loopNodes.length=0;for(let e of[this.sfxBus,this.uiBus,this.loopBus,this.loopFade,this.masterGain,this.compressor,this.makeupTrim,this.softClip])e.disconnect()}}};function hl(){if(typeof window>`u`)return null;let e=window;return e.AudioContext??e.webkitAudioContext??null}function gl(e){try{let t=e();t&&typeof t.catch==`function`&&t.catch(()=>void 0)}catch{}}function _l(e){return Uc(Kc(e,0))**1.5}var vl=class{context=null;engine=null;unavailable=!1;disposed=!1;volume=Rc.volume;paused=!1;constructor(){}unlock(){if(this.disposed||this.unavailable)return;if(!this.context){let e=hl();if(!e){this.unavailable=!0;return}let t=null;try{t=new e({latencyHint:`interactive`});let n=new ml(t,t.destination,_l(this.volume));n.setPaused(this.paused),this.context=t,this.engine=n}catch{this.unavailable=!0;let e=t;e&&gl(()=>e.close());return}}let e=this.context;e.state!==`running`&&e.state!==`closed`&&gl(()=>e.resume())}setVolume(e){this.volume=Uc(Kc(e,this.volume)),this.engine?.setVolume(_l(this.volume))}setPaused(e){this.paused=e,this.engine?.setPaused(e)}handlePlayerEvent(e,t){this.runningEngine()?.handlePlayerEvent(e,t)}update(e,t){this.runningEngine()?.update(e,t)}playCheckpoint(){this.runningEngine()?.playCheckpoint()}playFinish(){this.runningEngine()?.playFinish()}playRespawn(){this.runningEngine()?.playRespawn()}playUi(e){this.runningEngine()?.playUi(e)}dispose(){if(this.disposed)return;this.disposed=!0,this.engine?.dispose(),this.engine=null;let e=this.context;e&&e.state!==`closed`&&gl(()=>e.close()),this.context=null}runningEngine(){return!this.engine||!this.context||this.context.state!==`running`?null:this.engine}},yl=Math.PI/180,bl=Math.PI*2,xl={baseFov:80,near:.05,far:3e3,fovSprint:10,fovOverspeed:2,fovSlide:2.5,fovFall:2.5,fovMaxSpeedOffset:13,fovRate:4.5,fovReduceScale:.25,bobVerticalWalk:.014,bobVerticalSprint:.022,bobLateralWalk:.007,bobLateralSprint:.011,bobRollDeg:.2,bobWallRunWeight:.45,bobFadeRate:9,defaultStepLength:2,stridePullLimit:.5,strafeRollDeg:1.2,strafeRollRate:9,wallRunTiltDeg:10,wallRunTiltOmega:11,wallRunEyePull:.06,slideRollDeg:2.4,slidePitchDeg:1.2,slideOmega:12,landMinImpact:2.5,landMaxImpact:18,landDipImpulse:3.6,landPitchImpulse:1.25,jumpKickImpulse:.5,jumpPitchImpulse:.22,vaultDip:.06,vaultRollDeg:3.5,vaultPitchDeg:2.5,mantlePitchDownDeg:5,mantlePitchUpDeg:2,actionRate:28,maxHeightDip:.2,maxHeightRise:.04,reduceScale:.2};function Sl(e,t,n){return e<t?t:e>n?n:e}function Cl(e,t,n){return e+(t-e)*n}function wl(e,t,n){let r=Sl((n-e)/(t-e),0,1);return r*r*(3-2*r)}function Tl(e,t,n,r){return t+(e-t)*Math.exp(-n*r)}function El(e,t,n,r,i){let a=r*i;if(a<1e-6)return e;let o=Math.exp(-a);return n-(n-t)*(1-o)/a+(e-t)*o}function Dl(e,t,n){if(e<=t||e>=n)return 0;let r=Math.sin(Math.PI*(e-t)/(n-t));return r*r}var Ol=class{omega;zeta;value=0;velocity=0;constructor(e,t=1){this.omega=e,this.zeta=t}reset(e=0){this.value=e,this.velocity=0}impulse(e){this.velocity+=e}step(e,t=0){if(e<=0)return this.value;let n=this.omega,r=this.value-t,i=this.velocity;if(this.zeta<.999){let a=this.zeta*n,o=n*Math.sqrt(1-this.zeta*this.zeta),s=Math.exp(-a*e),c=Math.cos(o*e),l=Math.sin(o*e),u=(i+a*r)/o;this.value=t+s*(r*c+u*l),this.velocity=s*(i*c-(a*i+n*n*r)/o*l)}else{let a=Math.exp(-n*e),o=i+n*r;this.value=t+a*(r+o*e),this.velocity=a*(i-n*o*e)}return this.value}},kl=class{phase=-1;stepLength=xl.defaultStepLength;lastStride=NaN;lastFootstepStride=NaN;lastFoot=1;pendingCorrection=0;speedDriven=!1;reset(e){this.phase=-1,this.pendingCorrection=0,this.lastStride=e,this.lastFootstepStride=NaN,this.lastFoot=1}advance(e,t,n){Number.isNaN(this.lastStride)&&(this.lastStride=t);let r=t-this.lastStride;this.lastStride=t,(r<-.5||r>4)&&(r=0),n!==void 0&&Number.isFinite(n)&&(this.speedDriven=!0,this.stepLength=Vc.strideBase+Vc.stridePerSpeed*Math.max(0,n));let i=r/this.stepLength;this.phase+=i;let a=Math.max(0,i)*xl.stridePullLimit,o=Sl(this.pendingCorrection*(1-Math.exp(-14*e)),-a,a);this.phase+=o,this.pendingCorrection-=o}onTouchDown(e){let t=this.phase+this.pendingCorrection,n=Math.round((t-this.lastFoot)/2)*2+this.lastFoot;e?(this.phase=n,this.pendingCorrection=0):this.pendingCorrection=n-this.phase,this.lastFootstepStride=NaN}onFootstep(e,t){if(!this.speedDriven&&!Number.isNaN(this.lastFootstepStride)){let e=t-this.lastFootstepStride;e>.6&&e<3.5&&(this.stepLength+=(e-this.stepLength)*.5)}this.lastFootstepStride=t,this.lastFoot=e;let n=Number.isNaN(this.lastStride)?0:(t-this.lastStride)/this.stepLength,r=(e-(this.phase+this.pendingCorrection+Sl(n,-.25,.25)))%2;r>1&&(r-=2),r<-1&&(r+=2),this.pendingCorrection+=r}},Al=`rooftopFlowRig`;function jl(e){return e.userData.rooftopFlowRig??null}var Ml=16,Nl=.3,Pl=Math.PI/2-.001,Fl=.08,Il=class{camera;offsets={fov:0,roll:0,pitch:0,height:0,lateral:0};reduceMotion=!1;stride=new kl;rig={feet:new G,eyeHeight:Vc.standEyeHeight,stepPhase:0};fovOffset=0;bobWeight=0;bobSprintBlend=0;strafeRoll=0;wallTilt=new Ol(xl.wallRunTiltOmega,1);slideBlend=new Ol(xl.slideOmega,1);dip=new Ol(15,.72);pitchKick=new Ol(14,.8);actionHeightOffset=0;actionRoll=0;actionPitch=0;actionHeightTarget=0;actionRollTarget=0;actionPitchTarget=0;lastWallNormal=new G;constructor(){this.camera=new na(xl.baseFov,16/9,xl.near,xl.far),this.camera.rotation.order=`YXZ`,this.camera.userData[Al]=this.rig}setAspect(e){!Number.isFinite(e)||e<=0||(this.camera.aspect=e,this.camera.updateProjectionMatrix())}setReduceMotion(e){this.reduceMotion=e}handleEvent(e,t){switch(e.type){case`jump`:this.dip.impulse(xl.jumpKickImpulse),this.pitchKick.impulse(xl.jumpPitchImpulse);break;case`land`:{let t=Sl((Math.abs(e.impactSpeed)-xl.landMinImpact)/(xl.landMaxImpact-xl.landMinImpact),0,1);this.dip.impulse(-xl.landDipImpulse*t),this.pitchKick.impulse(-xl.landPitchImpulse*t),this.stride.onTouchDown(this.bobWeight<Fl);break}case`vaultEnd`:case`mantleEnd`:t.grounded&&this.stride.onTouchDown(this.bobWeight<Fl);break;case`footstep`:this.stride.onFootstep(e.foot,t.stride);break;case`respawn`:this.reset(t)}}reset(e){this.fovOffset=0,this.bobWeight=0,this.bobSprintBlend=0,this.strafeRoll=0,this.wallTilt.reset(),this.slideBlend.reset(),this.dip.reset(),this.pitchKick.reset(),this.actionHeightOffset=0,this.actionRoll=0,this.actionPitch=0,this.actionHeightTarget=0,this.actionRollTarget=0,this.actionPitchTarget=0,this.lastWallNormal.set(0,0,0),this.stride.reset(e.stride),this.rig.feet.set(e.position.x,e.position.y,e.position.z),this.rig.eyeHeight=e.eyeHeight,this.rig.stepPhase=this.stride.phase,this.offsets.fov=0,this.offsets.roll=0,this.offsets.pitch=0,this.offsets.height=0,this.offsets.lateral=0,this.camera.position.set(e.position.x,e.position.y+e.eyeHeight,e.position.z),this.camera.rotation.set(Sl(e.pitch,-Pl,Pl),e.yaw,0),this.setFov(xl.baseFov)}update(e,t,n){e=Sl(Number.isFinite(e)?e:0,0,.1);let r=xl,i=t.position.x-t.prevPosition.x,a=t.position.y-t.prevPosition.y,o=t.position.z-t.prevPosition.z,s=i*i+a*a+o*o>Ml,c=s?1:Sl(n,0,1),l=t.prevPosition.x+i*c,u=t.prevPosition.y+a*c,d=t.prevPosition.z+o*c,f=Cl(t.prevEyeHeight,t.eyeHeight,c),p=Math.sin(t.yaw),m=Math.cos(t.yaw),h=-p,g=t.velocity.x*m+t.velocity.z*h,_=t.state,v=_===`ground`||_===`crouch`,y=t.stride;!s&&(v||_===`wallrun`)&&(y-=(1-c)*Math.hypot(i,o)),this.stride.advance(e,y,t.speed);let b=this.stride.phase,x=Vc.sprintSpeed,S=r.fovSprint*wl(Vc.walkSpeed*.9,x,t.speed);S+=r.fovOverspeed*Sl((t.speed-x)/(Vc.slideMaxSpeed-x),0,1);let C=this.slideBlend.step(e,+(_===`slide`));S=Math.min(S+r.fovSlide*C,r.fovMaxSpeedOffset),S+=r.fovFall*wl(12,30,-t.velocity.y),this.fovOffset=Tl(this.fovOffset,S,r.fovRate,e);let w=0;v?w=wl(1,Vc.walkSpeed*.9,t.speed):_===`wallrun`&&(w=r.bobWallRunWeight),this.bobWeight=Tl(this.bobWeight,w,r.bobFadeRate,e),this.bobSprintBlend=Tl(this.bobSprintBlend,wl(Vc.walkSpeed,x,t.speed),r.bobFadeRate,e);let T=b-.1,E=-Math.cos(bl*T)*Cl(r.bobVerticalWalk,r.bobVerticalSprint,this.bobSprintBlend)*this.bobWeight,D=-Math.sin(Math.PI*T)*this.bobWeight,O=D*Cl(r.bobLateralWalk,r.bobLateralSprint,this.bobSprintBlend),k=D*r.bobRollDeg*yl,A=0;(_===`ground`||_===`air`)&&(A=-Sl(g/Vc.walkSpeed,-1,1)*r.strafeRollDeg*yl),this.strafeRoll=Tl(this.strafeRoll,A,r.strafeRollRate,e);let ee=_===`wallrun`?-t.wallSide*r.wallRunTiltDeg*yl:0,j=this.wallTilt.step(e,ee),M=t.wallNormal.x*t.wallNormal.x+t.wallNormal.y*t.wallNormal.y+t.wallNormal.z*t.wallNormal.z;_===`wallrun`&&M>.25&&this.lastWallNormal.set(t.wallNormal.x,0,t.wallNormal.z).normalize();let N=Sl(Math.abs(j)/(r.wallRunTiltDeg*yl),0,1)*r.wallRunEyePull,te=this.dip.step(e,0),P=this.pitchKick.step(e,0),ne=0,F=0,re=0,ie=Sl(t.actionProgress,0,1);if(_===`vault`)ne=-r.vaultDip*Math.sin(bl*ie)*(1-.5*wl(.35,.65,ie)),F=r.vaultRollDeg*yl*Math.sin(Math.PI*ie),re=-r.vaultPitchDeg*yl*Dl(ie,0,1);else if(_===`mantle`){let e=Sl(t.actionHeight/1.6,.45,1);re=(-r.mantlePitchDownDeg*Dl(ie,0,.65)+r.mantlePitchUpDeg*Dl(ie,.55,1))*yl*e}this.actionHeightOffset=El(this.actionHeightOffset,this.actionHeightTarget,ne,r.actionRate,e),this.actionRoll=El(this.actionRoll,this.actionRollTarget,F,r.actionRate,e),this.actionPitch=El(this.actionPitch,this.actionPitchTarget,re,r.actionRate,e),this.actionHeightTarget=ne,this.actionRollTarget=F,this.actionPitchTarget=re;let ae=this.reduceMotion?r.reduceScale:1,oe=+!this.reduceMotion,se=this.reduceMotion?r.fovReduceScale:1,I=(te+this.actionHeightOffset)*ae+E*oe,ce=I>0?r.maxHeightRise:r.maxHeightDip,le=ce*Math.tanh(I/ce),ue=N*ae,de=O*oe,fe=(P+this.actionPitch+C*r.slidePitchDeg*yl)*ae,pe=(this.strafeRoll+j+this.actionRoll+C*r.slideRollDeg*yl)*ae+k*oe,me=Math.max(Nl,f+le);this.camera.position.set(l+m*de+this.lastWallNormal.x*ue,u+me,d+h*de+this.lastWallNormal.z*ue),this.camera.rotation.set(Sl(t.pitch+fe,-Pl,Pl),t.yaw,pe),this.setFov(r.baseFov+this.fovOffset*se),this.offsets.fov=this.fovOffset*se,this.offsets.roll=pe,this.offsets.pitch=fe,this.offsets.height=me-f,this.offsets.lateral=de,this.rig.feet.set(l,u,d),this.rig.eyeHeight=f,this.rig.stepPhase=b}setFov(e){Math.abs(this.camera.fov-e)<1e-4||(this.camera.fov=e,this.camera.updateProjectionMatrix())}};function Ll(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new dr;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=Rl(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=Rl(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function Rl(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new Xn(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}var zl=.29,Bl=.27,Vl=.46,Hl=.46,Ul=.085,Wl=.095,Gl=.92,Kl=.25,ql=.3,Jl=.19,Yl=-.32,Xl=.03,Zl={skin:0xc98f6b,glove:2501425,shirt:9410980,pants:5923694,glovePad:4936799,shoe:1842980,sole:0xf0f2f4,accent:Lc.red},Ql=new G(0,1,0);function $l(e,t,n){return e<t?t:e>n?n:e}function eu(e,t,n){return e+(t-e)*n}function tu(e,t,n){let r=$l((n-e)/(t-e),0,1);return r*r*(3-2*r)}function nu(e,t,n,r){return t+(e-t)*Math.exp(-n*r)}function ru(e){return e-Math.floor(e)}function iu(e,t){let n=new q(t),r=e.getAttribute(`position`).count,i=new Float32Array(r*3);for(let e=0;e<r;e++)i[e*3]=n.r,i[e*3+1]=n.g,i[e*3+2]=n.b;return e.setAttribute(`color`,new Xn(i,3)),e}function au(e){let t=Ll(e,!1);if(!t)throw Error(`PlayerBody: body parts could not be merged`);for(let t of e)t.dispose();return t}var ou=[`ground`,`air`,`slide`,`crouch`,`wall`,`vault`,`mantle`];function su(e){return e===`wallrun`?`wall`:e}var cu=class{hand=new G;pole=new G;back=new G;fingers=new G;followForearm=0;curl=0;clear(){this.hand.set(0,0,0),this.pole.set(0,0,0),this.back.set(0,0,0),this.fingers.set(0,0,0),this.followForearm=0,this.curl=0}add(e,t,n,r,i,a){e<=0||(this.hand.addScaledVector(t,e),this.pole.addScaledVector(n,e),this.back.addScaledVector(r,e),this.curl+=i*e,a?this.fingers.addScaledVector(a,e):this.followForearm+=e)}},lu=class{ankle=new G;pole=new G;pitch=0;clear(){this.ankle.set(0,0,0),this.pole.set(0,0,0),this.pitch=0}add(e,t,n,r){e<=0||(this.ankle.addScaledVector(t,e),this.pole.addScaledVector(n,e),this.pitch+=r*e)}};function uu(e,t,n,r,i,a,o){let s=du.subVectors(t,e),c=s.length();c<1e-5?(s.set(0,-1,0),c=1e-5):s.divideScalar(c),c=$l(c,Math.abs(r-i)+.02,r+i-.004);let l=(r*r-i*i+c*c)/(2*c),u=Math.sqrt(Math.max(0,r*r-l*l)),d=fu.copy(n).addScaledVector(s,-n.dot(s));d.lengthSq()<1e-8&&(d.set(s.y,-s.x,0),d.lengthSq()<1e-8&&d.set(1,0,0)),d.normalize(),o.copy(e).addScaledVector(s,c),a.copy(e).addScaledVector(s,l).addScaledVector(d,u)}var du=new G,fu=new G,pu=class{root=new sn;armRig=new cn;bodyRig=new cn;arms;legs;torso;pelvis;shadowHead;geometries=[];materials=[];reduceMotion=!1;initialized=!1;weights={ground:1,air:0,slide:0,crouch:0,wall:0,vault:0,mantle:0};moveAmount=0;runAmount=0;moveDir=new W(0,1);armDrop=new Ol(13,.6);verticalSpeed=0;previousState=`ground`;ledgeY=0;ledgeFromEvent=!1;actionProgress=0;wallSide=1;wallNormal=new G;vaultPlant=new G;vaultDir=new W(0,-1);hasVaultPlant=!1;ownStride=new kl;euler=new Ut(0,0,0,`YXZ`);rigQuatInverse=new ut;feet=new G;v1=new G;v2=new G;v3=new G;v4=new G;v5=new G;mid=new G;end=new G;hipCenter=new G;neck=new G;hip=new G;head=new G;shoulder=new G;basisX=new G;basisY=new G;basisZ=new G;matrix=new Nt;constructor(){this.root.name=`PlayerBody`,this.armRig.name=`PlayerArms`,this.bodyRig.name=`PlayerLegs`,this.root.add(this.bodyRig,this.armRig);let e=new bi({vertexColors:!0,roughness:.82,metalness:0,flatShading:!0});this.materials.push(e);let t=Zl,n=this.geometry(iu(new oi(.039,.05,zl,6),t.shirt)),r=this.geometry(au([iu(new oi(.03,.042,Bl,6),t.skin),iu(new oi(.0335,.0355,.042,6).translate(0,Bl/2-.04,0),t.accent)])),i=e=>this.geometry(au([iu(new ai(.086,.038,.092).translate(0,0,-.046),t.glove),iu(new ai(.056,.008,.05).translate(0,.021,-.05),t.glovePad),iu(new ai(.027,.027,.062).translate(0,0,-.031).rotateY(e*.5).translate(-e*.047,-.006,-.022),t.glove)])),a=this.geometry(iu(new ai(.084,.03,.036).translate(0,0,-.018),t.glove)),o=this.geometry(iu(new ai(.082,.027,.052).translate(0,0,-.026),t.glove)),s=t=>{let s=this.limb(n,e,this.armRig),c=this.limb(r,e,this.armRig),l=this.limb(i(t),e,this.armRig),u=this.limb(a,e,l);u.position.set(0,0,-.092);let d=this.limb(o,e,u);return d.position.set(0,0,-.036),{side:t,shoulder:new G(t*Jl,Yl,Xl),upper:s,fore:c,hand:l,fingers:u,fingerTips:d,blend:new cu}};this.arms=[s(-1),s(1)];let c=this.geometry(iu(new oi(.058,.08,Vl,6),t.pants)),l=this.geometry(iu(new oi(.04,.058,Hl,6),t.pants)),u=this.geometry(au([iu(new ai(.098,.075,.15).translate(0,-.0325,.005),t.shoe),iu(new ai(.094,.05,.12).translate(0,-.045,-.125),t.shoe),iu(new ai(.114,.026,.3).translate(0,-.072,-.058),t.sole),iu(new ai(.1,.012,.045).translate(0,-.016,-.1),t.accent),iu(new ai(.07,.05,.012).translate(0,-.03,.083),t.accent)])),d=t=>{let n=this.limb(c,e,this.bodyRig),r=this.limb(l,e,this.bodyRig),i=this.limb(u,e,this.bodyRig);return i.rotation.order=`YXZ`,{side:t,thigh:n,shin:r,foot:i,blend:new lu}};this.legs=[d(-1),d(1)];let f=this.geometry(au([iu(new oi(.2,.15,.78,8).translate(0,-.11,0),t.shirt),iu(new oi(.075,.2,.22,8).translate(0,.39,0),t.shirt)]).rotateY(Math.PI/8).scale(1,1,.56));this.torso=this.limb(f,e,this.bodyRig);let p=this.geometry(iu(new ai(.3,.2,.18),t.pants));this.pelvis=this.limb(p,e,this.bodyRig);let m=new Cr({colorWrite:!1,depthWrite:!1});this.materials.push(m);let h=this.geometry(au([new ci(.115,1),new oi(.055,.07,.22,6).translate(0,-.17,.02).toNonIndexed()]));this.shadowHead=this.limb(h,m,this.bodyRig),this.shadowHead.name=`PlayerShadowHead`}setReduceMotion(e){this.reduceMotion=e}setVaultPlant(e,t,n){this.vaultPlant.set(e.x,e.y,e.z),this.vaultDir.set(t,n),this.hasVaultPlant=!0}handleEvent(e,t){switch(e.type){case`vaultStart`:this.hasVaultPlant=!1;break;case`land`:this.armDrop.impulse(-$l(Math.abs(e.impactSpeed)/18,0,1)*1.6),this.ownStride.onTouchDown(!1);break;case`jump`:this.armDrop.impulse(.7);break;case`footstep`:this.ownStride.onFootstep(e.foot,t.stride);break;case`mantleStart`:this.ledgeY=t.position.y+e.height,this.ledgeFromEvent=!0;break;case`mantleEnd`:this.ledgeFromEvent=!1;break;case`respawn`:this.reset(t)}}reset(e){let t=su(e.state);for(let e of ou)this.weights[e]=+(e===t);this.moveAmount=0,this.runAmount=0,this.moveDir.set(0,1),this.armDrop.reset(),this.verticalSpeed=0,this.previousState=e.state,this.ledgeFromEvent=!1,this.hasVaultPlant=!1,this.actionProgress=0,this.ownStride.reset(e.stride),this.initialized=!1}update(e,t,n){e=$l(Number.isFinite(e)?e:0,0,.1);let r=t.state!==this.previousState;if(!this.initialized){this.initialized=!0;let n=su(t.state);for(let e of ou)this.weights[e]=+(e===n);r=!0,e=0}this.previousState=t.state;let i=jl(n),a,o;i?(this.feet.copy(i.feet),a=i.eyeHeight,o=i.stepPhase):(this.feet.set(t.position.x,t.position.y,t.position.z),a=t.eyeHeight,this.ownStride.advance(e,t.stride,t.speed),o=this.ownStride.phase);let s=t.state,c=t.yaw,l=Math.sin(c),u=Math.cos(c);this.euler.setFromQuaternion(n.quaternion,`YXZ`);let d=this.euler.x,f=this.euler.z,p=tu(.25,1.45,-d);if((s===`vault`||s===`mantle`)&&(this.actionProgress=$l(t.actionProgress,0,1)),r&&s===`mantle`&&!this.ledgeFromEvent&&(this.ledgeY=this.feet.y+t.actionHeight),s===`wallrun`&&t.wallSide!==0){this.wallSide=t.wallSide;let e=t.wallNormal;e.x*e.x+e.z*e.z>.25?this.wallNormal.set(e.x,0,e.z).normalize():this.wallNormal.set(-this.wallSide*u,0,this.wallSide*l)}let m=su(s),h=0,g=m===`vault`||m===`mantle`?32:12;for(let t of ou)this.weights[t]=nu(this.weights[t],+(t===m),g,e),h+=this.weights[t];for(let e of ou)this.weights[e]/=h;let _=s===`ground`||s===`crouch`||s===`wallrun`;this.moveAmount=nu(this.moveAmount,_?tu(.3,2.6,t.speed):0,10,e),this.runAmount=nu(this.runAmount,tu(Vc.walkSpeed*.9,Vc.sprintSpeed*.92,t.speed),7,e),this.verticalSpeed=nu(this.verticalSpeed,t.velocity.y,10,e);let v=this.reduceMotion?0:$l(this.armDrop.step(e,0),-.09,.06);if(this.reduceMotion&&this.armDrop.reset(),t.speed>.5){let n=-t.velocity.x*l-t.velocity.z*u,r=t.velocity.x*u-t.velocity.z*l,i=1-Math.exp(-10*e);this.moveDir.x+=(r/t.speed-this.moveDir.x)*i,this.moveDir.y+=(n/t.speed-this.moveDir.y)*i,this.moveDir.lengthSq()>1e-4?this.moveDir.normalize():this.moveDir.set(0,1)}this.bodyRig.position.copy(this.feet),this.bodyRig.rotation.set(0,c,0);let y=d;y<-.35?y=-.35+(y+.35)*.35:y>.5&&(y=.5+(y-.5)*.4),this.armRig.position.copy(n.position),this.euler.set(y,c,f*.6,`YXZ`),this.armRig.quaternion.setFromEuler(this.euler),this.rigQuatInverse.copy(this.armRig.quaternion).invert();let b=n.position.x-this.feet.x,x=n.position.z-this.feet.z;this.head.set(b*u-x*l,n.position.y-this.feet.y,b*l+x*u),this.head.y<.3&&(this.head.y=a),this.poseLegsAndTorso(o,p),this.poseArms(o,v,p,l,u)}dispose(){this.root.removeFromParent();for(let e of this.geometries)e.dispose();for(let e of this.materials)e.dispose();this.geometries.length=0,this.materials.length=0}poseLegsAndTorso(e,t){let n=this.weights,r=this.actionProgress,i=n.ground+n.wall,a=this.v1,o=this.v2,s=.1+.15*t,c=this.head,l=c.y-Kl,u=this.runAmount*this.moveAmount,d=-.025*u*(.5+.5*Math.cos(2*Math.PI*(e-.1))),f=this.hipCenter.set(0,0,0);f.addScaledVector(this.v3.set(0,Gl-.03*u+d,s),i),f.addScaledVector(this.v3.set(0,Gl,s),n.air+n.mantle),f.addScaledVector(this.v3.set(.04,.9400000000000001,s),n.vault),f.addScaledVector(this.v3.set(0,.34,s+.12),n.crouch),f.addScaledVector(this.v3.set(0,.17,-.42),n.slide),f.y=Math.min(f.y,l-.26),f.x+=c.x*.4,f.z+=c.z*.4,this.neck.set(c.x,l,c.z+eu(s-.05*u,.1,n.slide));let p=eu(.26,.5,this.runAmount)*this.moveAmount,m=eu(.1,.3,this.runAmount)*this.moveAmount,h=$l(.55+this.verticalSpeed/14,.2,1);for(let t of this.legs){let c=t.side,l=t.blend;if(l.clear(),i>0){let t=ru(e/2+(c>0?.5:0)),n,r=0,u;if(t<.5){let e=t/.5;n=eu(1,-.9,e),u=eu(.22,-.55,e*e)}else{let e=(t-.5)/.5,i=e*e*(3-2*e);n=eu(-.9,1,i),r=Math.sin(Math.PI*e**.8),u=eu(-.7,.22,i)}let d=n*p;a.set(c*.105+this.moveDir.x*d,Ul+r*m,s-.02-this.moveDir.y*d),o.set(c*.12+this.moveDir.x*.4,.15,-1),l.add(i,a,o,u*this.moveAmount)}if(n.air>0){let e=c>0?1:.55;a.set(c*.115,Ul+.34*h*e,s+(c>0?-.2:.14)*(.5+.5*h)),o.set(c*.15,.1,-1),l.add(n.air,a,o,-.35)}if(n.slide>0&&(c<0?(a.set(-.08,.15,-1.3),o.set(-.25,1,0),l.add(n.slide,a,o,.75)):(a.set(.06,.12,-.93),o.set(1,.42,-.1),l.add(n.slide,a,o,.6))),n.crouch>0){let t=Math.sin(Math.PI*e+(c>0?Math.PI:0))*.1*this.moveAmount;a.set(c*.14,Ul,s-.12-t),o.set(c*.45,.2,-1),l.add(n.crouch,a,o,0)}if(n.vault>0){let e=Math.sin(Math.PI*r),t=this.v3.set(.14+.3*e+c*.04,-.5,-.8).normalize();a.copy(f),a.x+=c*Wl,a.addScaledVector(t,Vl),a.x+=.03*e,a.y-=Hl*.42,a.z+=Hl*.9,a.y=Math.max(a.y,.115),l.add(n.vault,a,t,-.55)}if(n.mantle>0){let e=c>0?tu(.35,.95,r):0;a.set(c*.11,.10500000000000001+.42*e,s+.06-.26*e),o.set(c*.2,.2,-1),l.add(n.mantle,a,o,-.45*(1-e))}this.hip.copy(f),this.hip.x+=c*Wl,uu(this.hip,l.ankle,l.pole,Vl,Hl,this.mid,this.end),this.placeSegment(t.thigh,this.hip,this.mid,Vl),this.placeSegment(t.shin,this.mid,this.end,Hl),t.foot.position.copy(this.end),t.foot.rotation.set(l.pitch,-c*.09,0)}let g=this.v1.copy(f);g.y-=.02,this.placeSegment(this.torso,g,this.neck,1),this.pelvis.position.copy(f),this.pelvis.position.y-=.03,this.pelvis.quaternion.copy(this.torso.quaternion),this.shadowHead.position.set(c.x,c.y+.01,this.neck.z-.05)}poseArms(e,t,n,r,i){let a=this.weights,o=this.actionProgress,s=this.v1,c=this.v2,l=this.v3,u=this.v4,d=this.reduceMotion?.6:1,f=a.ground*this.runAmount*this.moveAmount,p=a.ground-f+a.crouch,m=$l(this.verticalSpeed/8,-1,1),h=this.armRig.position.x,g=this.armRig.position.y,_=this.armRig.position.z;for(let v of this.arms){let y=v.side,b=v.blend;b.clear();let x=(y>0?1:-1)*Math.cos(Math.PI*e);if(p>0&&(s.set(y*.26,-.83+t,.03-.13*x*this.moveAmount),c.set(y*.25,0,1),l.set(y,0,-.2),b.add(p,s,c,l,.45,null)),f>0){let e=.5+.5*x*d,r=e*e*(3-2*e),i=eu(-.4,-.3,n);s.set(y*eu(.26,.215,r),eu(-.66,-.315,r)+t,eu(.13,i,r)),c.set(y*.4,-1,.8),l.set(y,.3,0),b.add(f,s,c,l,1,null)}if(a.air>0&&(s.set(y*(.35-.04*m),-.37+.07*m+t,-.3-.05*m),c.set(y*.8,-.8,.5),l.set(y*.5,1,0),u.set(-y*.22,.12,-1).normalize(),b.add(a.air,s,c,l,.18,u)),a.slide>0&&(s.set(y*.36,-.43,.08),c.set(y*.6,.1,1),l.set(y*.3,1,0),b.add(a.slide,s,c,l,.25,null)),a.wall>0){if(y===this.wallSide){let e=this.wallNormal,t=-e.z*this.wallSide,n=e.x*this.wallSide;s.set(this.feet.x-e.x*(Vc.radius-.035)+t*.4-h,-.32,this.feet.z-e.z*(Vc.radius-.035)+n*.4-_).applyQuaternion(this.rigQuatInverse),u.set(t,.75,n).normalize().applyQuaternion(this.rigQuatInverse),l.copy(e).applyQuaternion(this.rigQuatInverse),c.set(y*.3,-1,.6),b.add(a.wall,s,c,l,.05,u)}else s.set(y*.42,-.6,-.06),c.set(y*.5,-.4,1),l.set(y*.6,1,0),b.add(a.wall,s,c,l,.35,null)}if(a.vault>0){if(y<0){if(this.hasVaultPlant){let e=this.vaultDir.x,t=this.vaultDir.y,n=this.vaultPlant.x-h,r=this.vaultPlant.z-_,i=n*e+r*t,d=Math.max(tu(.1,.55,-i),tu(.8,1,o));s.set(n,this.vaultPlant.y+.03-g,r).applyQuaternion(this.rigQuatInverse);let f=s.sub(v.shoulder).length(),p=.74;f>p&&s.multiplyScalar(p/f),s.add(v.shoulder),s.lerpVectors(this.v5.set(-.17,-.27,-.46),s,tu(1.3,.7,i)),s.lerp(this.v5.set(-.37,-.34,-.3),d),u.set(e,0,t).applyQuaternion(this.rigQuatInverse).lerp(this.v5.set(.2,.15,-1),d).normalize(),l.set(0,1,0).applyQuaternion(this.rigQuatInverse).lerp(this.v5.set(-.5,1,0),d),c.set(-.6,.15,1).lerp(this.v5.set(-.8,-.7,.5),d),b.add(a.vault,s,c,l,eu(.05,.2,d),u)}else{let e=tu(.4,.95,o);s.set(eu(-.17,-.26,e),eu(-.24,-.54,e),eu(-.48,0,e)),c.set(-.6,.15,1),l.set(0,1,0),u.set(.12,0,-1).normalize(),b.add(a.vault,s,c,l,.05,u)}}else s.set(.37,-.33,-.3),c.set(.8,-.7,.5),l.set(.5,1,0),u.set(-.2,.15,-1).normalize(),b.add(a.vault,s,c,l,.2,u)}if(a.mantle>0){let e=this.ledgeY+.035-g,t=eu(-.26,-.85,tu(.1,.6,o));s.set(-r*.42+i*y*.2,Math.max(e,t),-i*.42-r*y*.2).applyQuaternion(this.rigQuatInverse),u.set(-r-i*y*.15,0,-i+r*y*.15).normalize().applyQuaternion(this.rigQuatInverse),l.set(0,1,0).applyQuaternion(this.rigQuatInverse),c.set(y*.9,-.5,.5),b.add(a.mantle,s,c,l,.1,u)}this.placeArm(v)}}placeArm(e){let t=e.blend,n=this.shoulder.copy(e.shoulder),r=this.basisX.subVectors(t.hand,n),i=r.length(),a=i-.54;a>0&&n.addScaledVector(r,Math.min(a,ql)/i),uu(n,t.hand,t.pole,zl,Bl,this.mid,this.end);let o=this.mid,s=this.end;this.placeSegment(e.upper,n,o,zl),this.placeSegment(e.fore,o,s,Bl);let c=this.basisZ.subVectors(s,o).normalize(),l=this.v4.copy(t.fingers).addScaledVector(c,t.followForearm);l.lengthSq()<1e-6&&l.copy(c),l.normalize(),this.basisZ.copy(l).negate(),this.basisY.copy(t.back).addScaledVector(l,-t.back.dot(l)),this.basisY.lengthSq()<1e-6&&this.basisY.set(0,1,0).addScaledVector(l,-l.y),this.basisY.lengthSq()<1e-6&&this.basisY.set(1,0,0),this.basisY.normalize(),this.basisX.crossVectors(this.basisY,this.basisZ),this.matrix.makeBasis(this.basisX,this.basisY,this.basisZ),e.hand.quaternion.setFromRotationMatrix(this.matrix),e.hand.position.copy(s),e.fingers.rotation.x=-t.curl*(Math.PI/2),e.fingerTips.rotation.x=-t.curl*(Math.PI/2)}placeSegment(e,t,n,r){let i=this.basisX.subVectors(n,t),a=i.length();a<1e-6||(i.divideScalar(a),e.position.addVectors(t,n).multiplyScalar(.5),e.quaternion.setFromUnitVectors(Ql,i),e.scale.set(1,a/r,1))}geometry(e){return this.geometries.push(e),e}limb(e,t,n){let r=new Fr(e,t);return r.frustumCulled=!1,r.castShadow=!0,r.receiveShadow=!1,n.add(r),r}},X=.001,mu=X*2,hu=.01,gu=.15,_u=.06,vu=.25,yu=class{position={x:0,y:0,z:0};velocity={x:0,y:0,z:0};height;radius;blockedX=0;blockedZ=0;hitCeiling=!1;hitFloor=!1;stepDelta=0;floorContactX=0;floorContactZ=0;cornerAssistMinHeight=0;depenetrationCount=0;world;tuning;scratch=[];sweepHit=null;constructor(e,t){this.world=e,this.tuning=t,this.radius=t.radius,this.height=t.standHeight}move(e,t,n,r,i){this.blockedX=0,this.blockedZ=0,this.hitCeiling=!1,this.hitFloor=!1,this.stepDelta=0;let a=Math.hypot(e,t,n);if(a===0)return;let o=this.radius*vu,s=Math.max(1,Math.ceil(a/o)),c=e/s,l=n/s,u=t/s;for(let e=0;e<s;e++)if(this.moveHorizontal(c,l,r,i)&&(this.hitFloor=!0,this.floorContactX=this.position.x,this.floorContactZ=this.position.z,u=0),u!==0){let e=this.position.y;if(this.sweepY(u),this.sweepHit){if(u<0){this.hitFloor=!0;let t=(this.position.y-e)/u,n=1-Math.min(1,Math.max(0,t));this.floorContactX=this.position.x-(this.blockedX===0?c*n:0),this.floorContactZ=this.position.z-(this.blockedZ===0?l*n:0)}else this.hitCeiling=!0;u=0}}}moveHorizontal(e,t,n,r){if(e===0&&t===0)return!1;let i=this.position,a=i.x,o=i.y,s=i.z;this.sweepX(e);let c=this.sweepHit,l=i.x;this.sweepZ(t);let u=this.sweepHit,d=i.z,f=c!==null,p=u!==null;if((f||p)&&n){let n=i.x,c=i.z,l=(n-a)**2+(c-s)**2;i.x=a,i.z=s,this.sweepY(this.tuning.stepHeight);let u=i.y-o;if(u>.001){this.sweepX(e);let n=this.sweepHit!==null;this.sweepZ(t);let c=this.sweepHit!==null;this.sweepY(-u);let d=this.sweepHit!==null&&!(r&&this.sweepHit.noClimb),f=(i.x-a)**2+(i.z-s)**2;if(d&&f>l+1e-10)return this.blockedX=n?e>0?1:-1:0,this.blockedZ=c?t>0?1:-1:0,this.stepDelta+=i.y-o,r}i.x=n,i.y=o,i.z=c}if(c&&!u){let t=Math.abs(e)-Math.abs(l-a);this.slipAroundCorner(!0,c,e>0?1:-1,t)&&(f=!1)}else if(u&&!c){let e=Math.abs(t)-Math.abs(d-s);this.slipAroundCorner(!1,u,t>0?1:-1,e)&&(p=!1)}return e!==0&&(this.blockedX=f?e>0?1:-1:0),t!==0&&(this.blockedZ=p?t>0?1:-1:0),!1}slipAroundCorner(e,t,n,r){let i=this.position,a=this.radius;if(r<=1e-6||t.maxY-i.y<=this.cornerAssistMinHeight)return!1;let o=e?i.z:i.x,s=e?t.minZ:t.minX,c=e?t.maxZ:t.maxX,l=o+a-s,u=c-(o-a),d=l<=u?-1:1,f=Math.min(l,u);if(f>gu||f<=0)return!1;let p=i.x,m=i.z;e?this.sweepZ(d*f):this.sweepX(d*f);let h=this.sweepHit===null;if(h&&=(e?this.sweepX(n*_u):this.sweepZ(n*_u),this.sweepHit===null),i.x=p,i.z=m,!h)return!1;let g=d*Math.min(f,r);return e?this.sweepZ(g):this.sweepX(g),!0}snapToGround(e){let t=this.position.y;return this.sweepY(-e),this.sweepHit?(this.stepDelta+=this.position.y-t,!0):(this.position.y=t,!1)}distanceToGround(e){let t=this.position.y;this.sweepY(-e);let n=this.sweepHit?t-this.position.y:1/0;return this.position.y=t,n}touchesWall(e,t){let n=this.position,r=this.radius,i=r-gu,a=hu,o=n.y+this.tuning.stepHeight+X,s=n.y+this.height-X;if(o>=s)return!1;if(e!==0){let t=n.x+e*r,c=e>0?t-X:t-a,l=e>0?t+a:t+X;return this.world.overlapsBox(c,o,n.z-i,l,s,n.z+i)}let c=n.z+t*r,l=t>0?c-X:c-a,u=t>0?c+a:c+X;return this.world.overlapsBox(n.x-i,o,l,n.x+i,s,u)}canFit(e){let t=this.position,n=this.radius-X;return!this.world.overlapsBox(t.x-n,t.y+X,t.z-n,t.x+n,t.y+e-X,t.z+n)}ceilingHeight(e){let t=this.position,n=this.radius-X,r=this.world.queryBox(t.x-n,t.y+X,t.z-n,t.x+n,t.y+e,t.z+n,this.scratch),i=1/0;for(let e=0;e<r.length;e++){let n=r[e].minY-t.y;n>.001&&n<i&&(i=n)}return i}integrateGravity(e,t,n){let r=this.tuning.terminalSpeed,i=this.velocity.y,a=0,o=e;if(i>0&&t>0){let e=i/t,n=Math.min(e,o);a+=i*n-.5*t*n*n,i=e<=o?0:i-t*n,o-=n}if(o>0){if(i<=-r)i=-r,a+=i*o;else{let e=n>0?(i+r)/n:1/0,t=Math.min(e,o);a+=i*t-.5*n*t*t,i-=n*t,e<o&&(i=-r,a+=i*(o-t))}}return this.velocity.y=i,a}resolvePenetration(){let e=this.position,t=X*3,n=!1;for(let r=0;r<4;r++){let r=this.radius,i=this.world.queryBox(e.x-r+t,e.y+t,e.z-r+t,e.x+r-t,e.y+this.height-t,e.z+r-t,this.scratch);if(i.length===0)break;let a=i[0],o=e.x+r-a.minX,s=a.maxX-(e.x-r),c=e.y+this.height-a.minY,l=a.maxY-e.y,u=e.z+r-a.minZ,d=a.maxZ-(e.z-r),f=Math.min(o,s,c,l,u,d);f===l?e.y=a.maxY:f===o?e.x=a.minX-r:f===s?e.x=a.maxX+r:f===u?e.z=a.minZ-r:f===d?e.z=a.maxZ+r:e.y=a.minY-this.height,this.depenetrationCount++,n=!0}return n}sweepX(e){if(this.sweepHit=null,e===0)return;let t=this.position,n=this.radius,r=t.y+X,i=t.y+this.height-X,a=t.z-n+X,o=t.z+n-X,s=Math.abs(e),c=null;if(e>0){let l=t.x+n,u=this.world.queryBox(l-mu,r,a,l+e,i,o,this.scratch);for(let e=0;e<u.length;e++){let t=u[e],n=t.minX-l;if(n<-.002)continue;let r=n>0?n:0;r<s&&(s=r,c=t)}c?t.x=c.minX-n:t.x+=e}else{let l=t.x-n,u=this.world.queryBox(l+e,r,a,l+mu,i,o,this.scratch);for(let e=0;e<u.length;e++){let t=u[e],n=l-t.maxX;if(n<-.002)continue;let r=n>0?n:0;r<s&&(s=r,c=t)}c?t.x=c.maxX+n:t.x+=e}this.sweepHit=c}sweepZ(e){if(this.sweepHit=null,e===0)return;let t=this.position,n=this.radius,r=t.y+X,i=t.y+this.height-X,a=t.x-n+X,o=t.x+n-X,s=Math.abs(e),c=null;if(e>0){let l=t.z+n,u=this.world.queryBox(a,r,l-mu,o,i,l+e,this.scratch);for(let e=0;e<u.length;e++){let t=u[e],n=t.minZ-l;if(n<-.002)continue;let r=n>0?n:0;r<s&&(s=r,c=t)}c?t.z=c.minZ-n:t.z+=e}else{let l=t.z-n,u=this.world.queryBox(a,r,l+e,o,i,l+mu,this.scratch);for(let e=0;e<u.length;e++){let t=u[e],n=l-t.maxZ;if(n<-.002)continue;let r=n>0?n:0;r<s&&(s=r,c=t)}c?t.z=c.maxZ+n:t.z+=e}this.sweepHit=c}sweepY(e){if(this.sweepHit=null,e===0)return;let t=this.position,n=this.radius-X,r=t.x-n,i=t.x+n,a=t.z-n,o=t.z+n,s=Math.abs(e),c=null;if(e>0){let n=t.y+this.height,l=this.world.queryBox(r,n-mu,a,i,n+e,o,this.scratch);for(let e=0;e<l.length;e++){let t=l[e],r=t.minY-n;if(r<-.002)continue;let i=r>0?r:0;i<s&&(s=i,c=t)}c?t.y=c.minY-this.height:t.y+=e}else{let n=t.y,l=this.world.queryBox(r,n+e,a,i,n+mu,o,this.scratch);for(let e=0;e<l.length;e++){let t=l[e],r=n-t.maxY;if(r<-.002)continue;let i=r>0?r:0;i<s&&(s=i,c=t)}c?t.y=c.maxY:t.y+=e}this.sweepHit=c}};function bu(e,t,n,r,i,a,o,s,c){let l=Math.hypot(e.x,e.z),u=e.x*t+e.z*n,d=e.x-u*t,f=e.z-u*n,p=Math.hypot(d,f),m=Math.max(0,p-a*i);u>=0&&(u=Math.sqrt(Math.max(0,l*l-m*m)));let h=Math.sqrt(Math.max(0,r*r-m*m)),g=p>1e-9?m/p:0;if(u<h)u=Math.min(h,u+(u<s?a:o)*i);else{let e=Math.hypot(u,m);if(e>r&&e>1e-9){let t=Math.max(r,e-c*i)/e;u*=t,g*=t}}e.x=t*u+d*g,e.z=n*u+f*g}function xu(e,t,n){let r=Math.hypot(e.x,e.z);if(r<=0)return;let i=Math.max(0,r-t*n)/r;e.x*=i,e.z*=i}function Su(e,t,n,r,i,a,o=1){let s=Math.hypot(e.x,e.z);if(o!==1&&s>1e-6){let r=e.x/s,i=e.z/s,a=t*r+n*i;if(a<0){let e=a*(1-o);t-=r*e,n-=i*e}}e.x+=t*r*a,e.z+=n*r*a;let c=Math.max(i,s),l=Math.hypot(e.x,e.z);if(l>c&&l>0){let t=c/l;e.x*=t,e.z*=t}}function Cu(e,t){return e===`easeOut`?Math.sin(t*Math.PI*.5):e===`easeIn`?1-Math.cos(t*Math.PI*.5):t}function wu(e,t,n){let r=t<=0?0:t>=1?1:t,i=e.segments,a=0;for(;a<i.length-1&&r>i[a].endTime;)a++;let o=i[a],s=a>0?i[a-1].endTime:0,c=o.endTime-s,l=c>1e-9?Math.min(1,Math.max(0,(r-s)/c)):1,u=o.fromAlong+(o.toAlong-o.fromAlong)*Cu(o.alongEase,l),d=o.fromUp+(o.toUp-o.fromUp)*Cu(o.upEase,l);n.x=e.startX+e.dirX*u,n.y=e.startY+d,n.z=e.startZ+e.dirZ*u}var Tu=[.3,1,1.6],Eu=.9,Du=.06,Ou=.15,ku=.4,Au=80,ju=.57,Mu=.92,Nu=10,Pu=.002,Fu=.025,Iu=4,Lu=.3,Ru=.05,zu=.02,Bu=.6,Vu=.04,Hu=4,Uu=.3,Wu=1.3,Gu=1.3,Ku=.08,qu=.6,Ju=1,Yu=class{slideTime=0;slideCooldownTimer=0;slideBoostTimer=0;wallActive=!1;wallNormalX=0;wallNormalZ=0;wallTangentX=0;wallTangentZ=0;wallSide=1;wallTime=0;wallSpeed=0;wallNormalAlongX=!1;wallPlane=0;wallCooldownTimer=0;wallChainCount=0;usedWalls=[];world;physics;tuning;scratch=[];candidates=[];samplePoint={x:0,y:0,z:0};predicted={x:0,y:0,z:0,velocityY:0};constructor(e,t,n){this.world=e,this.physics=t,this.tuning=n}reset(){this.slideTime=0,this.slideCooldownTimer=0,this.slideBoostTimer=0,this.wallActive=!1,this.wallNormalX=0,this.wallNormalZ=0,this.wallTangentX=0,this.wallTangentZ=0,this.wallSide=1,this.wallTime=0,this.wallSpeed=0,this.wallPlane=0,this.wallCooldownTimer=0,this.wallChainCount=0,this.usedWalls.length=0}tick(e){this.slideCooldownTimer>0&&(this.slideCooldownTimer-=e),this.slideBoostTimer>0&&(this.slideBoostTimer-=e),this.wallCooldownTimer>0&&(this.wallCooldownTimer-=e)}onGrounded(){this.wallChainCount=0,this.usedWalls.length=0}canStartSlide(){let e=this.physics.velocity;return this.slideCooldownTimer<=0&&Math.hypot(e.x,e.z)>=this.tuning.slideMinStartSpeed}beginSlide(){let e=this.tuning,t=this.physics.velocity;this.physics.height=e.slideHeight,this.slideTime=0;let n=Math.hypot(t.x,t.z);if(this.slideBoostTimer<=0&&n>0&&n<e.slideMaxSpeed){let r=Math.min(n+e.slideBoost,e.slideMaxSpeed);t.x*=r/n,t.z*=r/n,this.slideBoostTimer=e.slideBoostCooldown}}updateSlide(e,t,n,r){let i=this.tuning,a=this.physics.velocity;this.slideTime+=e;let o=Math.hypot(a.x,a.z);if(o<=1e-6)return;let s=a.x/o,c=a.z/o;if(r){let r=s*n-c*t,a=s*t+c*n,o=Math.atan2(r,a),l=Math.max(-i.slideSteer*e,Math.min(i.slideSteer*e,o)),u=Math.cos(l),d=Math.sin(l),f=s*u-c*d,p=s*d+c*u;s=f,c=p}let l=Math.max(0,o-i.slideFriction*e);a.x=s*l,a.z=c*l}slideShouldEnd(e){let t=this.tuning,n=this.physics.velocity;return Math.hypot(n.x,n.z)<t.slideEndSpeed||this.slideTime>=t.slideMaxTime||!e&&this.slideTime>=t.slideMinTime}endSlide(){this.slideCooldownTimer=this.tuning.slideCooldown}findWallToRun(){let e=this.tuning;if(this.wallActive||this.wallCooldownTimer>0||this.wallChainCount>=e.wallRunMaxChain)return null;let t=this.physics.velocity,n=Math.hypot(t.x,t.z);if(n<e.wallRunMinSpeed)return null;let r=null;for(let i=0;i<2;i++){let a=i===0,o=Math.abs(a?t.z:t.x);if(o<n*ju)continue;let s=a?t.x:t.z;for(let t=0;t<2;t++){let i=t===0?1:-1;if(s*i>1.5)continue;let c=o>=n*Mu?e.wallRunReach:e.wallRunAngledReach,l=this.probeRunnableWall(a,i,c);if(Number.isNaN(l)||this.isWallUsed(a,i,l))continue;let u=this.gapToPlane(a,i,l);(!r||u<r.gap)&&(r={normalAlongX:a,normalSign:i,plane:l,gap:u})}}return!r||this.physics.distanceToGround(e.wallRunMinGroundClearance)!==1/0?null:r}beginWallRun(e){let t=this.tuning,n=this.physics.velocity;this.wallActive=!0,this.wallNormalAlongX=e.normalAlongX,this.wallPlane=e.plane,this.wallNormalX=e.normalAlongX?e.normalSign:0,this.wallNormalZ=e.normalAlongX?0:e.normalSign;let r=(e.normalAlongX?n.z:n.x)>=0?1:-1;this.wallTangentX=e.normalAlongX?0:r,this.wallTangentZ=e.normalAlongX?r:0;let i=-this.wallTangentZ,a=this.wallTangentX;this.wallSide=-(this.wallNormalX*i+this.wallNormalZ*a)>0?1:-1,this.wallSpeed=Math.hypot(n.x,n.z),this.wallTime=0;let o=Math.min(0,n.y+Nu);n.y=Math.max(t.wallRunEntryLift+o*.4,-2.5),n.x=this.wallTangentX*this.wallSpeed,n.z=this.wallTangentZ*this.wallSpeed,this.wallChainCount++,this.usedWalls.push(this.measureWall(e))}stepWallRun(e){let t=this.tuning,n=this.physics,r=n.velocity,i=this.wallNormalAlongX?this.wallNormalX:this.wallNormalZ;if(this.wallTime+=e,this.wallTime>t.wallRunMaxTime)return`timeout`;let a=this.probeWallFace(this.wallNormalAlongX,i,Eu,t.wallRunReach+.1);if(Number.isNaN(a)||Math.abs(a-this.wallPlane)>Du)return`wallEnded`;this.wallSpeed=this.wallSpeed<t.wallRunSpeed?Math.min(t.wallRunSpeed,this.wallSpeed+t.wallRunAccel*e):Math.max(t.wallRunSpeed,this.wallSpeed-t.overspeedDecay*e),r.x=this.wallTangentX*this.wallSpeed,r.z=this.wallTangentZ*this.wallSpeed;let o=t.gravity*t.wallRunGravityScale,s=n.integrateGravity(e,o,o),c=this.gapToPlane(this.wallNormalAlongX,i,this.wallPlane),l=Math.max(0,Math.min(c+.02,t.wallRunHugSpeed*e)),u=r.x*e-this.wallNormalX*l,d=r.z*e-this.wallNormalZ*l;return n.cornerAssistMinHeight=1/0,n.move(u,s,d,!0,!0),n.hitFloor?`landed`:(n.hitCeiling&&r.y>0&&(r.y=0),(this.wallNormalAlongX?n.blockedZ:n.blockedX)===0?`running`:`blocked`)}endWallRun(e=!0){let t=this.tuning,n=this.physics.velocity,r=e?this.wallSpeed:0;n.x=this.wallTangentX*r+this.wallNormalX*t.wallRunDetachPush,n.z=this.wallTangentZ*r+this.wallNormalZ*t.wallRunDetachPush,this.detach()}wallJump(){let e=this.tuning,t=this.physics.velocity;t.x=this.wallTangentX*this.wallSpeed+this.wallNormalX*e.wallJumpPush,t.z=this.wallTangentZ*this.wallSpeed+this.wallNormalZ*e.wallJumpPush,t.y=e.wallJumpUp,this.detach()}wallJumpWastesCrossing(){let e=this.tuning,t=this.physics.position,n=this.predicted,r=t.y-Iu,i=e.gravity*e.fallGravityScale;n.x=t.x,n.y=t.y,n.z=t.z,n.velocityY=e.wallJumpUp;let a=this.wallTangentX*this.wallSpeed+this.wallNormalX*e.wallJumpPush,o=this.wallTangentZ*this.wallSpeed+this.wallNormalZ*e.wallJumpPush;if(this.followPath(a,o,e.gravity,i,1/0,r)===`support`)return!1;let s=Math.max(this.wallSpeed,e.wallRunSpeed),c=this.usedWalls[this.usedWalls.length-1],l=e.wallRunMaxTime-this.wallTime;if(c){let e=this.alongWall(this.wallNormalAlongX),t=(this.wallNormalAlongX?this.wallTangentZ:this.wallTangentX)>0?c.to-e:e-c.from;l=Math.min(l,Math.max(0,t)/s)}n.x=t.x,n.y=t.y,n.z=t.z,n.velocityY=this.physics.velocity.y;let u=this.wallTangentX*s,d=this.wallTangentZ*s,f=e.gravity*e.wallRunGravityScale,p=this.followPath(u,d,f,f,l,r);if(p===`free`){let t=u+this.wallNormalX*e.wallRunDetachPush,n=d+this.wallNormalZ*e.wallRunDetachPush;p=this.followPath(t,n,e.gravity,i,1/0,r)}return p===`support`}followPath(e,t,n,r,i,a){let o=this.tuning,s=this.predicted,c=this.physics.radius-.02,l=Fu;for(let u=0;u<i&&s.y>a;u+=l){let i=s.velocityY>0?n:r;s.x+=e*l,s.z+=t*l,s.y+=s.velocityY*l-.5*i*l*l,s.velocityY-=i*l;let a=this.world.queryBox(s.x-c,s.y+X,s.z-c,s.x+c,s.y+o.standHeight,s.z+c,this.scratch);if(a.length!==0){for(let e=0;e<a.length;e++){let t=a[e],n=t.maxY-s.y;if(n<=o.stepHeight||n<=o.mantleMaxHeight-Lu&&!t.noClimb||n>o.mantleMaxHeight&&!t.noWallRun)return`support`}return`blocked`}}return`free`}cancelWallRun(){this.wallActive=!1,this.wallCooldownTimer=0}blocksMantleTowards(e,t,n,r){if(this.wallActive)return!0;let i=this.tuning,a=e!==0,o=a?-e:-t;if(this.wallCooldownTimer>0&&this.wallNormalX===-e&&this.wallNormalZ===-t)return!0;if(this.wallChainCount>=i.wallRunMaxChain)return!1;let s=Math.hypot(n,r);if(s<i.wallRunMinSpeed)return!1;let c=Math.abs(a?r:n);if(c<s*ju)return!1;let l=c>=s*Mu?i.wallRunReach:i.wallRunAngledReach,u=this.probeRunnableWall(a,o,l);return!Number.isNaN(u)&&!this.isWallUsed(a,o,u)}detach(){this.wallActive=!1,this.wallCooldownTimer=this.tuning.wallRunReattachDelay}alongWall(e){return e?this.physics.position.z:this.physics.position.x}isWallUsed(e,t,n){let r=this.alongWall(e);for(let i of this.usedWalls)if(i.normalAlongX===e&&i.normalSign===t&&!(Math.abs(i.plane-n)>=Ou)&&r>=i.from-ku&&r<=i.to+ku)return!0;return!1}measureWall(e){let t=this.physics.position,n=this.alongWall(e.normalAlongX),r=e.plane-e.normalSign*.05,i=Math.min(r,e.plane)-Du,a=Math.max(r,e.plane)+Du,o=t.y+Tu[0],s=t.y+Tu[Tu.length-1],c=e.normalAlongX?this.world.queryBox(i,o,n-Au,a,s,n+Au,this.scratch):this.world.queryBox(n-Au,o,i,n+Au,s,a,this.scratch),l=n,u=n,d=!0;for(;d;){d=!1;for(let t=0;t<c.length;t++){let n=c[t];if(n.noWallRun)continue;let r=e.normalAlongX?e.normalSign>0?n.maxX:n.minX:e.normalSign>0?n.maxZ:n.minZ;if(Math.abs(r-e.plane)>Du)continue;let i=e.normalAlongX?n.minZ:n.minX,a=e.normalAlongX?n.maxZ:n.maxX;a<l-ku||i>u+ku||(i<l&&(l=i,d=!0),a>u&&(u=a,d=!0))}}return{normalAlongX:e.normalAlongX,normalSign:e.normalSign,plane:e.plane,from:l,to:u}}gapToPlane(e,t,n){let r=this.physics.position;return((e?r.x:r.z)-t*this.physics.radius-n)*t}probeRunnableWall(e,t,n){let r=NaN;for(let i=0;i<Tu.length;i++){let a=this.probeWallFace(e,t,Tu[i],n);if(Number.isNaN(a))return NaN;if(i===0)r=a;else if(Math.abs(a-r)>Du)return NaN}return r}probeWallFace(e,t,n,r){let i=this.physics.position,a=this.physics.radius,o=e?i.x:i.z,s=e?i.z:i.x,c=o-t*a,l=c-t*r,u=c+t*X*3,d=Math.min(l,u),f=Math.max(l,u),p=a*.6,m=i.y+n-.05,h=i.y+n+.05,g=e?this.world.queryBox(d,m,s-p,f,h,s+p,this.scratch):this.world.queryBox(s-p,m,d,s+p,h,f,this.scratch),_=1/0,v=NaN,y=!1;for(let n=0;n<g.length;n++){let r=g[n],i=e?t>0?r.maxX:r.minX:t>0?r.maxZ:r.minZ,a=(c-i)*t;a<-.003||(a<_-Pu?(_=a,v=i,y=r.noWallRun):a<=_+Pu&&r.noWallRun&&(y=!0))}return y?NaN:v}planVault(e,t,n,r=0){let i=this.tuning,a=this.physics.position,o=this.physics.radius,s=a.y,c=2*o+.1,l=i.vaultReach+r,u=l+2*o+i.vaultMaxDepth+.4,d=a.x+e*(u+1.5),f=a.z+t*(u+1.5),p=this.world.queryBox(Math.min(a.x,d)-o,s-Bu-.05,Math.min(a.z,f)-o,Math.max(a.x,d)+o,s+i.vaultMaxHeight+i.vaultClearance+i.standHeight+.05,Math.max(a.z,f)+o,this.candidates),m=!1;for(let e=0;e<p.length;e++){let t=p[e];if(t.maxY>s+i.stepHeight&&t.minY<s+i.vaultMaxHeight){m=!0;break}}if(!m)return null;let h=-1,g=-1,_=!1,v=0,y=0;for(let n=1;n*Ru<=u+1e-9;n++){let r=n*Ru,i=this.obstacleTopAt(p,a.x+e*r,a.z+t*r,s);if(h<0){if(i===0){if(r>l+Ru*.5)return null;continue}h=r}if(i===1/0){if(_=!0,r<=h+c+1e-9)return null;break}if(i===0){g=r;break}i>v&&(v=i),r<=h+c+1e-9&&i>y&&(y=i)}if(h<0)return null;let b=Math.max(n,i.vaultExitSpeed),x=Math.max(0,h-Ru-.01),S=g-h-2*o;if(!_&&g>0&&S<=i.vaultMaxDepth+Ru&&v>=i.vaultMinHeight&&v<=i.vaultMaxHeight){let n=v+i.vaultClearance,r=g+.02,o=r+(.45+.8*n),c=this.floorTopAt(p,a.x+e*o,a.z+t*o,s-Bu,s+i.stepHeight);if(c!==-1/0){let i=this.buildVault(e,t,b,v,x,n,r,{along:o,up:c-s});if(this.isMoveClear(i,p))return i}if(this.hasLandingBeyond(e,t,r,s,n)){let i=this.buildVault(e,t,b,v,x,n,r,null);if(this.isMoveClear(i,p))return i}}if(y>=i.vaultMinHeight&&y<=i.vaultMaxHeight){let n=y+i.vaultClearance,r=h+c,o=this.floorTopAt(p,a.x+e*r,a.z+t*r,s+y-.2,s+n,Ku),l=this.hasLandingBeyond(e,t,r,s,n,Gu,Gu);if(o!==-1/0&&l){let i=this.buildVault(e,t,b,y,x,n,r,null,!0);if(this.isMoveClear(i,p))return i}}return null}buildVault(e,t,n,r,i,a,o,s,c=!1){let l=this.tuning,u=this.physics.position,d=Math.max(i/n,a/l.vaultRiseSpeed),f=Math.max(0,o-i)/n,p=s?Math.max((s.along-o)/n,(a-s.up)/(l.vaultRiseSpeed*1.25)):0,m=d+f+p,h=Math.min(m,l.vaultTime),g=[{endTime:d/m,fromAlong:0,fromUp:0,toAlong:i,toUp:a,alongEase:`linear`,upEase:`easeOut`},{endTime:(d+f)/m,fromAlong:i,fromUp:a,toAlong:o,toUp:a,alongEase:`linear`,upEase:`linear`}];return s?g.push({endTime:1,fromAlong:o,fromUp:a,toAlong:s.along,toUp:s.up,alongEase:`linear`,upEase:`easeIn`}):g[1].endTime=1,{kind:`vault`,duration:h,height:r,bodyHeight:l.slideHeight,startX:u.x,startY:u.y,startZ:u.z,dirX:e,dirZ:t,exitSpeed:n,groundRise:s?s.up:c?r:a*.6,onto:c,segments:g}}hasLandingBeyond(e,t,n,r,i,a=Uu,o=Wu){let s=this.physics.position,c=s.x+e*(n+a),l=s.z+t*(n+a),u=s.x+e*(n+o),d=s.z+t*(n+o),f=Ku;return this.world.overlapsBox(Math.min(c,u)-f,r-Hu,Math.min(l,d)-f,Math.max(c,u)+f,r+i-X,Math.max(l,d)+f)}obstacleTopAt(e,t,n,r){let i=this.tuning,a=this.physics.radius-X,o=0;for(let s=0;s<e.length;s++){let c=e[s];if(!(c.minX>=t+a||c.maxX<=t-a||c.minZ>=n+a||c.maxZ<=n-a)&&!(c.maxY<=r+i.stepHeight)&&!(c.minY>=r+i.vaultMaxHeight)){if(c.noClimb||c.maxY-r>i.vaultMaxHeight+1e-6)return 1/0;c.maxY-r>o&&(o=c.maxY-r)}}return o}floorTopAt(e,t,n,r,i,a=this.physics.radius-X){let o=a,s=-1/0;for(let a=0;a<e.length;a++){let c=e[a];c.minX>=t+o||c.maxX<=t-o||c.minZ>=n+o||c.maxZ<=n-o||c.maxY>i+.001||c.maxY<r||c.maxY>s&&(s=c.maxY)}return s}isMoveClear(e,t){let n=this.tuning,r=this.samplePoint,i=0;for(let t of e.segments)i+=Math.abs(t.toAlong-t.fromAlong)+Math.abs(t.toUp-t.fromUp);let a=Math.max(2,Math.ceil(i*1.6/zu));for(let n=1;n<=a;n++)if(wu(e,n/a,r),this.boxTouches(t,r.x,r.y,r.z,e.bodyHeight))return!1;return!this.boxTouches(t,r.x,r.y,r.z,n.standHeight)}boxTouches(e,t,n,r,i){let a=this.physics.radius-X,o=n+X,s=n+i-X;for(let n=0;n<e.length;n++){let i=e[n];if(i.minX<t+a&&i.maxX>t-a&&i.minY<s&&i.maxY>o&&i.minZ<r+a&&i.maxZ>r-a)return!0}return!1}planMantle(e,t,n,r,i=!0){let a=this.tuning,o=this.physics.position,s=this.physics.radius,c=o.y,l=s-X,u=c+a.mantleMaxHeight+1e-6,d=o.x-l,f=o.x+l,p=o.z-l,m=o.z+l;e>0?(d=o.x+s-X,f=o.x+s+n):e<0?(d=o.x-s-n,f=o.x-s+X):t>0?(p=o.z+s-X,m=o.z+s+n):(p=o.z-s-n,m=o.z-s+X);let h=this.world.queryBox(d,c+X,p,f,u,m,this.scratch);if(h.length===0)return null;let g=1/0;for(let n=0;n<h.length;n++){let r=h[n];if(r.noClimb&&r.maxY>c+a.mantleMinHeight)return null;let i=e>0?r.minX-(o.x+s):e<0?o.x-s-r.maxX:t>0?r.minZ-(o.z+s):o.z-s-r.maxZ;i<g&&(g=i)}g<0&&(g=0);let _=g+2*s+.05,v=o.x+e*_,y=o.z+t*_,b=Math.min(o.x,v)-l,x=Math.max(o.x,v)+l,S=Math.min(o.z,y)-l,C=Math.max(o.z,y)+l,w=this.world.queryBox(b,c+X,S,x,u,C,this.candidates),T=-1,E=-1/0;for(;;){let e=1/0,t=null;for(let n=0;n<w.length;n++){let r=w[n];r.maxY>E&&r.maxY<e&&r.maxY<=u&&(e=r.maxY,t=r)}if(!t)return null;E=e;let n=e-c;if(n<a.mantleMinHeight||t.noClimb)continue;let r=n+Vu;if(this.world.overlapsBox(o.x-l,c+this.physics.height-.001,o.z-l,o.x+l,c+r+a.standHeight,o.z+l))return null;if(!this.world.overlapsBox(b,c+r-Vu*.5,S,x,c+r+a.standHeight,C)){T=n;break}}let D=T+Vu,O=Math.min(1,Math.max(0,(T-a.mantleMinHeight)/(a.mantleMaxHeight-a.mantleMinHeight))),k=a.mantleMinTime+(a.mantleMaxTime-a.mantleMinTime)*O,A=Math.max(a.mantleExitSpeed,r*(1-.6*O)),ee=_,j=c+T,M=_+.02,N=_+qu,te=e===0?o.x-l:o.x+e*(e>0?M:N),P=e===0?o.x+l:o.x+e*(e>0?N:M),ne=t===0?o.z-l:o.z+t*(t>0?M:N),F=t===0?o.z+l:o.z+t*(t>0?N:M);if(!this.world.overlapsBox(te,j-Ju,ne,P,j+Vu,F)){if(!i)return null;let n=0;for(let r=0;r<w.length;r++){let i=w[r];if(Math.abs(i.maxY-j)>.001)continue;let a=e>0?i.maxX-(o.x+s):e<0?o.x-s-i.minX:t>0?i.maxZ-(o.z+s):o.z-s-i.minZ;a-g>n&&(n=a-g)}ee=Math.min(_,g+s+Math.max(.05,n)/2),A=r>a.walkSpeed?r*(1-.6*O):0}let re=Math.min(.75,Math.max(.35,D/(D+ee)));return{kind:`mantle`,duration:k,height:T,bodyHeight:a.standHeight,startX:o.x,startY:o.y,startZ:o.z,dirX:e,dirZ:t,exitSpeed:A,groundRise:T,onto:!1,segments:[{endTime:re,fromAlong:0,fromUp:0,toAlong:0,toUp:D,alongEase:`linear`,upEase:`easeOut`},{endTime:1,fromAlong:0,fromUp:D,toAlong:ee,toUp:D,alongEase:`easeIn`,upEase:`linear`}]}}},Xu=.05,Zu=.7,Qu=.25,$u=.12,ed=.12,td=12,nd=.5,rd=.5,id=.8,ad=.3,od=.12,sd=20,cd=class{snapshot;lastLandingPoint={x:0,y:0,z:0};tuning;physics;parkour;events=[];state=`air`;stateTime=0;jumpBufferTimer=0;interactBufferTimer=0;coyoteTimer=0;landingGraceTimer=0;coyoteKind=`ground`;jumpCutAvailable=!1;airSpeedCap;slideRequested=!1;sprinting=!1;scripted=null;scriptedTime=0;stanceEyeHeight;stanceEyeVelocity=0;vaultEyeError=0;catchOffset=0;catchVelocity=0;catchFallSpeed=0;stepEyeOffset=0;strideDistance=0;nextFoot=0;wishX=0;wishZ=0;wishMagnitude=0;wishForward=0;scratchPoint={x:0,y:0,z:0};constructor(e,t=Vc){this.tuning=t,this.physics=new yu(e,t),this.parkour=new Yu(e,this.physics,t),this.airSpeedCap=t.airMaxSpeed,this.stanceEyeHeight=t.standEyeHeight,this.snapshot={position:{x:0,y:0,z:0},prevPosition:{x:0,y:0,z:0},velocity:{x:0,y:0,z:0},yaw:0,pitch:0,state:`air`,stateTime:0,grounded:!1,height:t.standHeight,eyeHeight:t.standEyeHeight,prevEyeHeight:t.standEyeHeight,speed:0,sprinting:!1,wallSide:0,wallNormal:{x:0,y:0,z:0},actionProgress:0,actionHeight:0,stride:0,canVault:!1}}get depenetrationCount(){return this.physics.depenetrationCount}drainEvents(){let e=this.events;return this.events=[],e}respawn(e){let t=this.tuning;this.state===`slide`?this.events.push({type:`slideEnd`}):this.state===`wallrun`?this.events.push({type:`wallrunEnd`}):this.state===`vault`?this.events.push({type:`vaultEnd`}):this.state===`mantle`&&this.events.push({type:`mantleEnd`});let n=this.physics;n.position.x=e.position[0],n.position.y=e.position[1],n.position.z=e.position[2],n.velocity.x=0,n.velocity.y=0,n.velocity.z=0,n.height=t.standHeight,this.parkour.reset(),this.jumpBufferTimer=0,this.interactBufferTimer=0,this.coyoteTimer=0,this.landingGraceTimer=0,this.coyoteKind=`ground`,this.jumpCutAvailable=!1,this.airSpeedCap=t.airMaxSpeed,this.slideRequested=!1,this.sprinting=!1,this.scripted=null,this.scriptedTime=0,this.stanceEyeHeight=t.standEyeHeight,this.stanceEyeVelocity=0,this.vaultEyeError=0,this.catchOffset=0,this.catchVelocity=0,this.catchFallSpeed=0,this.stepEyeOffset=0,this.strideDistance=0,this.nextFoot=0;let r=n.snapToGround(.1);n.stepDelta=0,this.state=r?`ground`:`air`,this.stateTime=0;let i=this.snapshot;i.yaw=e.yaw,i.pitch=0,i.stride=0,i.actionProgress=0,i.actionHeight=0,i.canVault=!1,this.lastLandingPoint.x=n.position.x,this.lastLandingPoint.y=n.position.y,this.lastLandingPoint.z=n.position.z,this.writeSnapshot(),i.eyeHeight=t.standEyeHeight,i.prevEyeHeight=i.eyeHeight,i.prevPosition.x=i.position.x,i.prevPosition.y=i.position.y,i.prevPosition.z=i.position.z,this.events.push({type:`respawn`})}step(e,t){if(!(e>0))return;let n=this.tuning,r=this.snapshot,i=this.physics;r.prevPosition.x=r.position.x,r.prevPosition.y=r.position.y,r.prevPosition.z=r.position.z,r.prevEyeHeight=r.eyeHeight,r.yaw=t.yaw,r.pitch=t.pitch,this.stateTime+=e,this.parkour.tick(e),this.coyoteTimer>0&&(this.coyoteTimer-=e),this.landingGraceTimer>0&&(this.landingGraceTimer-=e),this.jumpBufferTimer=t.jumpPressed?n.jumpBufferTime:this.jumpBufferTimer-e,this.interactBufferTimer=t.interactPressed?n.interactBufferTime:this.interactBufferTimer-e,t.slidePressed&&(this.slideRequested=!0),!t.slideHeld&&!t.slidePressed&&(this.slideRequested=!1),this.computeWish(t);let a=i.position.x,o=i.position.z;switch(this.state){case`ground`:case`crouch`:this.updateGround(e,t);break;case`slide`:this.updateSlide(e,t);break;case`air`:this.updateAir(e,t);break;case`wallrun`:this.updateWallRun(e,t);break;case`vault`:case`mantle`:this.updateScripted(e)}this.state!==`vault`&&this.state!==`mantle`&&i.resolvePenetration();let s=Math.hypot(i.position.x-a,i.position.z-o);this.updateStride(s),this.updateEyeHeight(e);let c=this.planInteractMove();r.canVault=c?this.state===`ground`||c.kind===`vault`&&!c.onto:this.state===`ground`&&this.isVaultComingUp(),this.writeSnapshot()}computeWish(e){let t=Math.sin(e.yaw),n=Math.cos(e.yaw),r=-t*e.moveZ+n*e.moveX,i=-n*e.moveZ-t*e.moveX,a=Math.hypot(r,i);a<Xu?(this.wishX=0,this.wishZ=0,this.wishMagnitude=0,this.wishForward=0):(r/=a,i/=a,this.wishX=r,this.wishZ=i,this.wishMagnitude=Math.min(1,a),this.wishForward=r*-t+i*-n)}setState(e){this.state!==e&&(this.state=e,this.stateTime=0)}updateGround(e,t){let n=this.tuning,r=this.physics,i=r.velocity,a=this.state===`crouch`;if(this.parkour.onGrounded(),i.y=0,a&&!t.slideHeld&&r.canFit(n.standHeight)){r.height=n.standHeight,this.setState(`ground`),this.updateGround(e,t);return}if(!a&&this.interactBufferTimer>0&&this.tryStartInteractMove(e))return;if(this.jumpBufferTimer>0&&(!a||r.canFit(n.standHeight))){r.height=n.standHeight,this.startJump(`ground`),this.updateAir(e,t);return}if(!a){if(this.slideRequested&&t.slideHeld&&this.parkour.canStartSlide()){this.startSlide(),this.updateSlide(e,t);return}if(t.slideHeld&&Math.hypot(i.x,i.z)<n.slideMinStartSpeed){r.height=n.slideHeight,this.setState(`crouch`),this.updateGround(e,t);return}}this.sprinting=!a&&this.wishMagnitude>0&&t.sprint&&this.wishForward>=Zu;let o=a?n.crouchSpeed:this.sprinting?n.sprintSpeed:n.walkSpeed,s=this.landingGraceTimer>0?n.landingGraceFriction:1,c=this.projectWishAlongWalls();if(c>0){let t=(a?td:n.overspeedDecay)*s;bu(i,this.wishX,this.wishZ,o*this.wishMagnitude*c,e,n.groundAccel,n.sprintAccel,n.walkSpeed,t)}else xu(i,n.groundFriction*s,e);r.cornerAssistMinHeight=0,r.move(i.x*e,0,i.z*e,!0,!1),this.absorbWallHits();let l=r.snapToGround(n.stepHeight);this.stepEyeOffset-=r.stepDelta,l||(a&&r.canFit(n.standHeight)&&(r.height=n.standHeight),this.leaveGround(`ground`))}projectWishAlongWalls(){if(this.wishMagnitude<=0)return 0;let e=this.physics,t=this.wishX,n=this.wishZ;t!==0&&e.touchesWall(t>0?1:-1,0)&&(t=0),n!==0&&e.touchesWall(0,n>0?1:-1)&&(n=0);let r=Math.hypot(t,n);return r<Xu?0:(this.wishX=t/r,this.wishZ=n/r,r)}absorbWallHits(){let e=this.physics,t=e.velocity;e.blockedX!==0&&t.x*e.blockedX>0&&(t.x=0),e.blockedZ!==0&&t.z*e.blockedZ>0&&(t.z=0)}leaveGround(e){let t=this.physics.velocity;this.coyoteTimer=this.tuning.coyoteTime,this.coyoteKind=e,this.jumpCutAvailable=!1,this.airSpeedCap=Math.max(this.tuning.airMaxSpeed,Math.hypot(t.x,t.z)),this.setState(`air`)}startJump(e){let t=this.tuning,n=this.physics.velocity;n.y=t.jumpSpeed,this.jumpBufferTimer=0,this.coyoteTimer=0,this.landingGraceTimer=0,this.jumpCutAvailable=!0,this.airSpeedCap=Math.max(t.airMaxSpeed,Math.hypot(n.x,n.z)),this.events.push({type:`jump`,kind:e}),this.setState(`air`)}startSlide(){this.parkour.beginSlide(),this.slideRequested=!1,this.sprinting=!1,this.events.push({type:`slideStart`}),this.setState(`slide`)}updateSlide(e,t){let n=this.tuning,r=this.physics,i=r.velocity;if(this.parkour.onGrounded(),i.y=0,this.jumpBufferTimer>0&&r.canFit(n.standHeight)){this.parkour.endSlide(),this.events.push({type:`slideEnd`}),r.height=n.standHeight,this.startJump(`slide`),this.updateAir(e,t);return}this.parkour.updateSlide(e,this.wishX,this.wishZ,this.wishMagnitude>0),r.cornerAssistMinHeight=0,r.move(i.x*e,0,i.z*e,!0,!1),this.absorbWallHits();let a=r.snapToGround(n.stepHeight);this.stepEyeOffset-=r.stepDelta,a?this.parkour.slideShouldEnd(t.slideHeld)&&(this.parkour.endSlide(),this.events.push({type:`slideEnd`}),!t.slideHeld&&r.canFit(n.standHeight)?(r.height=n.standHeight,this.setState(`ground`)):this.setState(`crouch`)):(this.parkour.endSlide(),this.events.push({type:`slideEnd`}),r.canFit(n.standHeight)&&(r.height=n.standHeight),this.leaveGround(`slide`))}updateAir(e,t){let n=this.tuning,r=this.physics,i=r.velocity;if(r.height<n.standHeight&&r.canFit(n.standHeight)&&(r.height=n.standHeight),t.slideHeld&&(this.slideRequested=!0),this.interactBufferTimer>0&&r.height===n.standHeight&&this.tryStartInteractMove(e))return;this.jumpBufferTimer>0&&this.coyoteTimer>0&&this.startJump(this.coyoteKind),this.jumpCutAvailable&&(i.y<=0?this.jumpCutAvailable=!1:t.jumpHeld||(i.y*=n.jumpCutFactor,this.jumpCutAvailable=!1)),this.wishMagnitude>0&&Su(i,this.wishX,this.wishZ,n.airAccel*this.wishMagnitude,this.airSpeedCap,e,n.airBrakeScale),t.sprint||(this.sprinting=!1);let a=i.x,o=i.z,s=r.integrateGravity(e,n.gravity,n.gravity*n.fallGravityScale);r.cornerAssistMinHeight=n.mantleMaxHeight,r.move(i.x*e,s,i.z*e,!0,!0);let c=r.blockedX,l=r.blockedZ;if(this.absorbWallHits(),r.hitCeiling&&i.y>0&&(i.y=0),this.stepEyeOffset-=r.stepDelta,r.hitFloor){this.land(t);return}let u=this.parkour.findWallToRun();u?(this.parkour.beginWallRun(u),this.jumpCutAvailable=!1,this.coyoteTimer=0,this.events.push({type:`wallrunStart`,side:this.parkour.wallSide}),this.setState(`wallrun`)):r.height===n.standHeight&&this.tryAutoMantle(c,l,a,o)}land(e){let t=this.tuning,n=this.physics,r=n.velocity,i=Math.max(0,-r.y);if(r.y=0,this.lastLandingPoint.x=n.floorContactX,this.lastLandingPoint.y=n.position.y,this.lastLandingPoint.z=n.floorContactZ,this.events.push({type:`land`,impactSpeed:i}),i>t.hardLandingSpeed){let e=Math.min(1,(i-t.hardLandingSpeed)/(t.hardLandingMaxSpeed-t.hardLandingSpeed)),n=1-t.hardLandingScrub*e;r.x*=n,r.z*=n}this.parkour.onGrounded(),this.landingGraceTimer=t.landingGraceTime,this.jumpCutAvailable=!1,this.coyoteTimer=0,this.strideDistance=0,n.height<t.standHeight?this.setState(`crouch`):this.slideRequested&&e.slideHeld&&this.parkour.canStartSlide()?this.startSlide():this.setState(`ground`)}tryAutoMantle(e,t,n,r){let i=this.tuning,a=this.wishMagnitude>0?this.wishX:0,o=this.wishMagnitude>0?this.wishZ:0,s=!1;if(this.wishMagnitude<=0){let e=this.snapshot.yaw,t=-Math.sin(e),n=-Math.cos(e);if(Math.abs(t)>=id){let e=t>0?1:-1;this.physics.touchesWall(e,0)&&(a=e,s=!0)}else if(Math.abs(n)>=id){let e=n>0?1:-1;this.physics.touchesWall(0,e)&&(o=e,s=!0)}}for(let c=0;c<2;c++){let l=c===0,u=l?e:t,d=l?a:o,f=0;if(u===0?Math.abs(d)>=nd&&(f=d>0?1:-1):f=u,f===0)continue;let p=l?f:0,m=l?0:f;if(this.parkour.blocksMantleTowards(p,m,n,r))continue;let h=Math.max(0,n*p+r*m),g=u!==0||!s,_=this.parkour.planMantle(p,m,i.mantleContactReach,h,g);if(_){this.startScripted(_);return}}}updateWallRun(e,t){let n=this.parkour,r=this.physics.velocity;if(this.jumpBufferTimer>0&&(n.wallTime<Qu||n.wallJumpWastesCrossing())&&(this.jumpBufferTimer=0),this.jumpBufferTimer>0){n.wallJump(),this.jumpBufferTimer=0,this.jumpCutAvailable=!1,this.airSpeedCap=Math.max(this.tuning.airMaxSpeed,Math.hypot(r.x,r.z)),this.events.push({type:`wallrunEnd`}),this.events.push({type:`jump`,kind:`wall`}),this.setState(`air`),this.updateAir(e,t);return}if(t.slidePressed){this.endWallRunIntoAir(!0),this.updateAir(e,t);return}let i=n.wallTangentX,a=n.wallTangentZ,o=n.wallSpeed;switch(n.stepWallRun(e)){case`running`:break;case`landed`:n.cancelWallRun(),this.events.push({type:`wallrunEnd`}),this.land(t);break;case`timeout`:case`wallEnded`:this.endWallRunIntoAir(!0),this.updateAir(e,t);break;case`blocked`:{this.endWallRunIntoAir(!1);let e=n.planMantle(i,a,this.tuning.mantleContactReach,o);e&&this.startScripted(e);break}}}endWallRunIntoAir(e){let t=this.physics.velocity;this.parkour.endWallRun(e),this.jumpCutAvailable=!1,this.airSpeedCap=Math.max(this.tuning.airMaxSpeed,Math.hypot(t.x,t.z)),this.events.push({type:`wallrunEnd`}),this.setState(`air`)}planInteractMove(){let e=this.tuning,t=this.physics;if(this.state!==`ground`&&this.state!==`air`||t.height!==e.standHeight)return null;let n=t.velocity,r=this.snapshot.yaw,i=-Math.sin(r),a=-Math.cos(r),o=Math.hypot(n.x,n.z),s=Math.max(0,n.x*i+n.z*a),c=this.parkour.planVault(i,a,s);if(c)return c;if(o>2){let e=n.x/o,t=n.z/o;if(e*i+t*a>=rd&&(c=this.parkour.planVault(e,t,o)))return c}let l=Math.abs(i)>=Math.abs(a)?i>0?1:-1:0,u=l===0?a>0?1:-1:0,d=Math.max(0,n.x*l+n.z*u);return(c=this.parkour.planVault(l,u,d))?c:this.parkour.blocksMantleTowards(l,u,n.x,n.z)?null:this.parkour.planMantle(l,u,e.mantleReach,d,!1)}isVaultComingUp(){let e=this.tuning,t=this.physics;if(t.height!==e.standHeight)return!1;let n=t.velocity,r=Math.hypot(n.x,n.z);if(r<2)return!1;let i=n.x/r,a=n.z/r,o=this.snapshot.yaw;return i*-Math.sin(o)+a*-Math.cos(o)<rd?!1:this.parkour.planVault(i,a,r,r*ad)!==null}tryStartInteractMove(e){let t=this.planInteractMove();return t?(this.interactBufferTimer=0,this.startScripted(t),this.updateScripted(e),!0):!1}startScripted(e){this.scripted=e,this.scriptedTime=0,e.kind===`vault`?this.vaultEyeError=this.stanceEyeHeight-this.tuning.standEyeHeight:this.state===`air`&&this.physics.velocity.y<0&&(this.catchFallSpeed=this.physics.velocity.y),this.physics.height=e.bodyHeight,this.physics.velocity.y=0,this.jumpCutAvailable=!1,this.coyoteTimer=0,this.snapshot.actionHeight=e.height,this.snapshot.actionProgress=0,e.kind===`vault`?this.events.push({type:`vaultStart`}):this.events.push({type:`mantleStart`,height:e.height}),this.setState(e.kind)}updateScripted(e){let t=this.scripted,n=this.physics;if(!t){this.setState(`air`);return}let r=this.tuning,i=n.position,a=n.velocity;this.scriptedTime+=e;let o=Math.min(1,this.scriptedTime/t.duration),s=this.scratchPoint;wu(t,o,s),a.x=(s.x-i.x)/e,a.y=(s.y-i.y)/e,a.z=(s.z-i.z)/e,i.x=s.x,i.y=s.y,i.z=s.z,this.snapshot.actionProgress=o,this.catchFallSpeed<0&&(this.catchVelocity+=Math.max(this.catchFallSpeed-a.y,-12),this.catchFallSpeed=0),o<1||(this.scripted=null,t.kind===`vault`&&(this.stanceEyeHeight=this.vaultStanceEye(t,1),this.stanceEyeVelocity=0),n.height=r.standHeight,a.x=t.dirX*t.exitSpeed,a.y=0,a.z=t.dirZ*t.exitSpeed,this.events.push(t.kind===`vault`?{type:`vaultEnd`}:{type:`mantleEnd`}),this.snapshot.actionProgress=0,this.snapshot.actionHeight=0,this.airSpeedCap=Math.max(r.airMaxSpeed,t.exitSpeed),n.stepDelta=0,n.snapToGround(ed)?(this.stepEyeOffset-=n.stepDelta,this.parkour.onGrounded(),this.landingGraceTimer=r.landingGraceTime,this.strideDistance=0,this.setState(`ground`)):this.setState(`air`))}updateStride(e){let t=this.state;if(t!==`ground`&&t!==`crouch`&&t!==`wallrun`||e<=0)return;let n=this.tuning,r=this.physics.velocity;this.snapshot.stride+=e,this.strideDistance+=e;let i=n.strideBase+n.stridePerSpeed*Math.hypot(r.x,r.z);this.strideDistance>=i&&(this.strideDistance-=i,this.events.push({type:`footstep`,surface:t===`wallrun`?`wall`:`ground`,foot:this.nextFoot}),this.nextFoot=+(this.nextFoot===0))}vaultStanceEye(e,t){let n=this.tuning,r=t*t*(3-2*t),i=this.physics.position.y-(e.startY+e.groundRise*r),a=Math.sin(Math.PI*t),o=od*a*a;return Math.min(n.standEyeHeight,Math.max(n.vaultEyeHeight,n.standEyeHeight-i+o))+this.vaultEyeError}updateEyeHeight(e){let t=this.tuning,n=this.state,r=this.scripted;if(n===`vault`&&r)this.vaultEyeError*=Math.exp(-t.eyeHeightLerp*e),this.stanceEyeHeight=this.vaultStanceEye(r,this.snapshot.actionProgress),this.stanceEyeVelocity=0;else{let r=n===`slide`||n===`crouch`||this.physics.height<t.standHeight?t.slideEyeHeight:t.standEyeHeight,i=t.eyeHeightLerp,a=this.stanceEyeHeight-r,o=Math.exp(-i*e),s=this.stanceEyeVelocity+i*a;this.stanceEyeHeight=r+(a+s*e)*o,this.stanceEyeVelocity=(this.stanceEyeVelocity-s*i*e)*o}if(this.catchOffset!==0||this.catchVelocity!==0){let t=Math.exp(-20*e),n=this.catchVelocity+sd*this.catchOffset;this.catchOffset=(this.catchOffset+n*e)*t,this.catchVelocity=(this.catchVelocity-n*sd*e)*t,Math.abs(this.catchOffset)<1e-4&&Math.abs(this.catchVelocity)<.001&&(this.catchOffset=0,this.catchVelocity=0)}this.stepEyeOffset*=Math.exp(-t.stepSmoothLerp*e),Math.abs(this.stepEyeOffset)<1e-4&&(this.stepEyeOffset=0);let i=t.stepHeight*1.5;this.stepEyeOffset>i?this.stepEyeOffset=i:this.stepEyeOffset<-i&&(this.stepEyeOffset=-i);let a=this.stanceEyeHeight+this.stepEyeOffset+this.catchOffset,o=this.physics.ceilingHeight(t.standHeight+.3);a>o-$u&&(a=o-$u),a<.2&&(a=.2),this.snapshot.eyeHeight=a}writeSnapshot(){let e=this.snapshot,t=this.physics,n=this.parkour,r=this.state;e.position.x=t.position.x,e.position.y=t.position.y,e.position.z=t.position.z,e.velocity.x=t.velocity.x,e.velocity.y=t.velocity.y,e.velocity.z=t.velocity.z,e.state=r,e.stateTime=this.stateTime,e.grounded=r===`ground`||r===`slide`||r===`crouch`,e.height=t.height,e.speed=Math.hypot(t.velocity.x,t.velocity.z),e.sprinting=this.sprinting&&(r===`ground`||r===`air`||r===`wallrun`),r===`wallrun`?(e.wallSide=n.wallSide,e.wallNormal.x=n.wallNormalX,e.wallNormal.y=0,e.wallNormal.z=n.wallNormalZ):(e.wallSide=0,e.wallNormal.x=0,e.wallNormal.y=0,e.wallNormal.z=0),r!==`vault`&&r!==`mantle`&&(e.actionProgress=0,e.actionHeight=0)}},Z={bayWidth:3,floorHeight:3.5,tileBays:4,tileFloors:4},ld={pitch:72,streetWidth:18},ud=[`white`,`panel`,`concrete`,`gray`,`dark`,`metal`,`red`,`glass`],dd=[`office`,`glass`,`concrete`],fd={white:0,concrete:1,panel:2,gray:3,metal:4,dark:5,glass:6,red:7};function pd(e){return Math.max(1,Math.round(e/Z.bayWidth))}function md(e){return Math.max(1,Math.round(e/Z.floorHeight))}function hd(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function gd(e,t,n){let r=new Float32Array(t*t);for(let e=0;e<r.length;e++)r[e]=n();let i=new Float32Array(e*e),a=t/e;for(let n=0;n<e;n++){let o=n*a,s=Math.floor(o),c=o-s,l=c*c*(3-2*c),u=s%t*t,d=(s+1)%t*t;for(let o=0;o<e;o++){let s=o*a,c=Math.floor(s),f=s-c,p=f*f*(3-2*f),m=c%t,h=(c+1)%t,g=r[u+m]*(1-p)+r[u+h]*p,_=r[d+m]*(1-p)+r[d+h]*p;i[n*e+o]=g*(1-l)+_*l}}return i}function _d(e){let t=document.createElement(`canvas`);t.width=e,t.height=e;let n=t.getContext(`2d`);if(!n)throw Error(`2D canvas is not available for procedural textures`);return{canvas:t,ctx:n}}function vd(e){let{size:t}=e,{canvas:n,ctx:r}=_d(t),i=hd(e.seed),a=gd(t,4,i),o=gd(t,16,i),s=e.streaks?gd(t,64,i):null,c=r.createImageData(t,t),l=c.data;for(let n=0;n<t;n++)for(let r=0;r<t;r++){let c=n*t+r,u=.985;if(u+=e.mottle*((a[c]-.5)*1.3+(o[c]-.5)*.7),u+=e.grain*(i()-.5),s){let i=Math.floor(r/12)%t;u+=e.streaks*(s[n*t+i]-.5)}let d=Math.max(0,Math.min(255,Math.round(u*255)));l[c*4]=d,l[c*4+1]=d,l[c*4+2]=d,l[c*4+3]=255}r.putImageData(c,0,0);let u=e.seams;if(u){let n=t/u.columns,a=t/u.rows;if(u.tone)for(let e=0;e<u.rows;e++)for(let t=0;t<u.columns;t++)r.fillStyle=`rgba(40, 60, 90, ${(i()*u.tone).toFixed(4)})`,r.fillRect(Math.round(t*n),Math.round(e*a),Math.ceil(n),Math.ceil(a));let o=(e,t,n,i)=>{r.fillStyle=`rgba(40, 60, 90, ${u.strength})`,r.fillRect(e,t,n,i),r.fillStyle=`rgba(255, 255, 255, ${u.strength*1.6})`,n>i?r.fillRect(e,t+i,n,1):r.fillRect(e+n,t,1,i)};for(let e=0;e<u.rows;e++){o(0,Math.round(e*a),t,2);let r=u.stagger&&e%2==1?n/2:0;for(let i=0;i<u.columns;i++)o(Math.round(i*n+r)%t,Math.round(e*a),2,Math.ceil(a))}if(e.tieHoles){r.fillStyle=`rgba(40, 60, 90, ${u.strength*1.5})`;for(let e=0;e<u.rows;e++)for(let i=0;i<u.columns;i++)for(let[o,s]of[[.25,.25],[.75,.25],[.25,.75],[.75,.75]])r.beginPath(),r.arc((i+o)*n,(e+s)*a,t/256,0,Math.PI*2),r.fill()}}return n}var yd=(e,t,n)=>`rgb(${Math.round(e)}, ${Math.round(t)}, ${Math.round(n)})`,bd=(e,t)=>yd(0,e*255,t*255),xd=1024,Sd=512;function Cd(){let e=_d(xd),t=xd/Sd;return e.ctx.scale(t,t),e}function wd(e){let t=Sd,n=Cd(),r=Cd(),i=hd(e),a=t/Z.tileBays,o=t/Z.tileFloors;n.ctx.fillStyle=yd(244,246,249),n.ctx.fillRect(0,0,t,t),r.ctx.fillStyle=bd(.86,0),r.ctx.fillRect(0,0,t,t);let s=Math.round(o*.3),c=Math.round(o*.5);for(let e=0;e<Z.tileFloors;e++){let l=e*o+s,u=n.ctx.createLinearGradient(0,l,0,l+c);u.addColorStop(0,yd(104,150,200)),u.addColorStop(1,yd(62,104,158)),n.ctx.fillStyle=u,n.ctx.fillRect(0,l,t,c),r.ctx.fillStyle=bd(.1,.78),r.ctx.fillRect(0,l,t,c);let d=Z.tileBays*2,f=t/d;for(let e=0;e<d;e++){let t=i();t<.14?(n.ctx.fillStyle=`rgba(226, 236, 246, 0.6)`,n.ctx.fillRect(e*f,l,f,c*(.35+i()*.55))):t<.5&&(n.ctx.fillStyle=`rgba(20, 44, 84, ${.05+i()*.14})`,n.ctx.fillRect(e*f,l,f,c))}n.ctx.fillStyle=`rgba(16, 36, 70, 0.4)`,n.ctx.fillRect(0,l,t,4),n.ctx.fillStyle=yd(206,214,224),n.ctx.fillRect(0,l-3,t,3),n.ctx.fillStyle=yd(252,253,254),n.ctx.fillRect(0,l+c,t,4),r.ctx.fillStyle=bd(.8,0),r.ctx.fillRect(0,l+c,t,4);for(let e=0;e<Z.tileBays;e++){let t=e*a;n.ctx.fillStyle=yd(240,243,247),n.ctx.fillRect(t-5,l,10,c),r.ctx.fillStyle=bd(.8,0),r.ctx.fillRect(t-5,l,10,c),n.ctx.fillStyle=yd(214,224,235),n.ctx.fillRect(t+a/2-1,l,3,c),r.ctx.fillStyle=bd(.6,.2),r.ctx.fillRect(t+a/2-1,l,3,c)}n.ctx.fillStyle=yd(240,243,247),n.ctx.fillRect(507,l,5,c),r.ctx.fillStyle=bd(.8,0),r.ctx.fillRect(507,l,5,c)}return{color:n.canvas,surface:r.canvas}}function Td(e){let t=Sd,n=Cd(),r=Cd(),i=hd(e),a=t/Z.tileFloors,o=Z.tileBays*2,s=t/o,c=Math.round(a*.24);for(let e=0;e<Z.tileFloors;e++)for(let t=0;t<o;t++){let o=t*s,l=e*a,u=.86+i()*.14,d=i()*10;n.ctx.fillStyle=yd((150+d)*u,196*u,240*u),n.ctx.fillRect(o,l,s,a),r.ctx.fillStyle=bd(.04+i()*.1,.86),r.ctx.fillRect(o,l,s,a),n.ctx.fillStyle=yd(104*u,152*u,208*u),n.ctx.fillRect(o,l+a-c,s,c),r.ctx.fillStyle=bd(.22,.8),r.ctx.fillRect(o,l+a-c,s,c)}for(let e=0;e<Z.tileFloors;e++){let i=e*a;for(let[e,o]of[[-2,4],[a-c-1,2]])n.ctx.fillStyle=yd(214,226,238),n.ctx.fillRect(0,i+e,t,o),r.ctx.fillStyle=bd(.5,.3),r.ctx.fillRect(0,i+e,t,o)}n.ctx.fillStyle=yd(214,226,238),n.ctx.fillRect(0,510,t,2);for(let e=0;e<o;e++){let i=e%2==0?4:2,a=e*s-i/2;n.ctx.fillStyle=yd(220,230,240),n.ctx.fillRect(a,0,i,t),r.ctx.fillStyle=bd(.5,.3),r.ctx.fillRect(a,0,i,t)}return n.ctx.fillStyle=yd(220,230,240),n.ctx.fillRect(510,0,2,t),{color:n.canvas,surface:r.canvas}}function Ed(e){let t=Sd,n=vd({size:xd,seed:e,grain:.012,mottle:.03}),r=Cd();r.ctx.drawImage(n,0,0,t,t),r.ctx.globalCompositeOperation=`multiply`,r.ctx.fillStyle=yd(226,230,235),r.ctx.fillRect(0,0,t,t),r.ctx.globalCompositeOperation=`source-over`;let i=Cd();i.ctx.fillStyle=bd(.92,0),i.ctx.fillRect(0,0,t,t);let a=t/Z.tileBays,o=t/Z.tileFloors;for(let e=0;e<Z.tileFloors;e++)for(let t=0;t<Z.tileBays;t++){let n=t*a,s=e*o;if(r.ctx.fillStyle=`rgba(60, 76, 100, 0.22)`,r.ctx.fillRect(n,s,a,2),r.ctx.fillRect(n,s,2,o),r.ctx.fillStyle=`rgba(255, 255, 255, 0.35)`,r.ctx.fillRect(n,s+2,a,1),r.ctx.fillRect(n+2,s,1,o),t%2==0){let e=Math.round(a*.2),t=Math.round(o*.56),c=Math.round(n+a*.5-e/2),l=Math.round(s+o*.22);r.ctx.fillStyle=yd(192,200,210),r.ctx.fillRect(c-3,l-3,e+6,t+6);let u=r.ctx.createLinearGradient(0,l,0,l+t);u.addColorStop(0,yd(96,142,194)),u.addColorStop(1,yd(56,96,150)),r.ctx.fillStyle=u,r.ctx.fillRect(c,l,e,t),r.ctx.fillStyle=`rgba(16, 36, 70, 0.4)`,r.ctx.fillRect(c,l,e,3),i.ctx.fillStyle=bd(.1,.78),i.ctx.fillRect(c,l,e,t)}}return{color:r.canvas,surface:i.canvas}}function Dd(){let{canvas:e,ctx:t}=_d(128);t.fillStyle=yd(96,106,118),t.fillRect(0,0,128,128);let n=12.8;for(let e=0;e<10;e++){let r=e*n,i=t.createLinearGradient(0,r,0,r+n);i.addColorStop(0,yd(226,231,237)),i.addColorStop(.55,yd(176,185,196)),i.addColorStop(.62,yd(70,80,94)),i.addColorStop(1,yd(104,114,128)),t.fillStyle=i,t.fillRect(0,r,128,n)}return e}function Od(){let{canvas:e,ctx:t}=_d(512),n=vd({size:512,seed:9107,grain:.02,mottle:.03}),r=512/ld.pitch,i=ld.streetWidth/2*r,a=3.2*r;t.fillStyle=yd(196,205,215),t.fillRect(0,0,512,512),t.fillStyle=`rgba(120, 136, 156, 0.25)`,t.fillRect(255,i,2,512-i*2),t.fillRect(i,255,512-i*2,2);let o=(e,n)=>{t.fillStyle=n,t.fillRect(0,0,512,e),t.fillRect(0,512-e,512,e),t.fillRect(0,0,e,512),t.fillRect(512-e,0,e,512)};o(i,yd(214,221,229)),o(i-a,yd(112,126,146)),t.fillStyle=`rgba(236, 242, 248, 0.75)`;let s=3*r;for(let e=i+s;e<512-i-s;e+=s*2.2)t.fillRect(e,0,s,1.5),t.fillRect(e,510.5,s,1.5),t.fillRect(0,e,1.5,s),t.fillRect(510.5,e,1.5,s);t.fillStyle=`rgba(236, 242, 248, 0.6)`;let c=i-a;for(let e=2;e<c-2;e+=5)for(let n of[!1,!0]){let r=n?512-e-2.5:e;t.fillRect(r,i+2,2.5,14),t.fillRect(r,512-i-16,2.5,14),t.fillRect(i+2,r,14,2.5),t.fillRect(512-i-16,r,14,2.5)}return t.globalCompositeOperation=`multiply`,t.drawImage(n,0,0),t.globalCompositeOperation=`source-over`,e}var kd=`
varying float vRfWorldY;
`,Ad=`
{
  vec4 rfWorld = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    rfWorld = instanceMatrix * rfWorld;
  #endif
  vRfWorldY = ( modelMatrix * rfWorld ).y;
}
`,jd=`
varying float vRfWorldY;
uniform vec4 uRfHaze;       // x: street Y, y: Y where the haze ends, z: strength, w: 1 / falloff distance
uniform vec3 uRfHazeColor;
`,Md=`
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  float rfDepthBelow = 1.0 - smoothstep( uRfHaze.x, uRfHaze.y, vRfWorldY );
  float rfHaze = rfDepthBelow * rfDepthBelow * ( 1.0 - exp( - vFogDepth * uRfHaze.w ) ) * uRfHaze.z;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, uRfHazeColor, rfHaze );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
`,Nd=`
				shadow = 0.0;
				for ( int rfX = -1; rfX <= 1; rfX ++ ) {
					for ( int rfY = -1; rfY <= 1; rfY ++ ) {
						shadow += texture( shadowMap, vec3( shadowCoord.xy + vec2( float( rfX ), float( rfY ) ) * radius, shadowCoord.z ) );
					}
				}
				shadow /= 9.0;
				vec2 rfEdge = abs( shadowCoord.xy * 2.0 - 1.0 );
				shadow = mix( shadow, 1.0, smoothstep( 0.84, 1.0, max( rfEdge.x, rfEdge.y ) ) );
`,Pd=/float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;[\s\S]*?\) \* 0\.2;/;function Fd(){let e=J.shadowmap_pars_fragment;return Pd.test(e)?e.replace(Pd,Nd):null}var Id=`
varying float vRfTop;
`,Ld=`
{
  #ifdef USE_INSTANCING
    mat4 rfBox = instanceMatrix;
  #else
    mat4 rfBox = modelMatrix;
  #endif
  vec3 rfScale = vec3( length( rfBox[ 0 ].xyz ), length( rfBox[ 1 ].xyz ), length( rfBox[ 2 ].xyz ) );
  vec2 rfUv;
  vRfTop = 0.0;
  if ( abs( normal.y ) > 0.5 ) {
    rfUv = position.xz;
    vRfTop = 1.0;
  } else {
    bool rfAlongZ = abs( normal.x ) > 0.5;
    float rfWidth = rfAlongZ ? rfScale.z : rfScale.x;
    float rfAlong = rfAlongZ ? position.z : position.x;
    float rfBays = max( 1.0, floor( rfWidth / ${Z.bayWidth.toFixed(3)} + 0.5 ) );
    float rfFloors = max( 1.0, floor( rfScale.y / ${Z.floorHeight.toFixed(3)} + 0.5 ) );
    float rfHash = fract( sin( dot( rfBox[ 3 ].xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
    vec2 rfShift = floor( vec2( rfHash, fract( rfHash * 7.31 ) ) * 4.0 );
    rfUv = vec2( ( rfAlong + 0.5 ) * rfBays, ( position.y - 0.5 ) * rfFloors ) + rfShift;
  }
  #ifdef USE_MAP
    vMapUv = ( mapTransform * vec3( rfUv, 1.0 ) ).xy;
  #endif
  #ifdef USE_METALNESSMAP
    vMetalnessMapUv = ( metalnessMapTransform * vec3( rfUv, 1.0 ) ).xy;
  #endif
  #ifdef USE_ROUGHNESSMAP
    vRoughnessMapUv = ( roughnessMapTransform * vec3( rfUv, 1.0 ) ).xy;
  #endif
}
`,Rd=class{anisotropy;textures=[];ownedMaterials=new Set;surfaceMaterials=new Map;decalMaterials=new Map;facadeMaterials=new Map;facadeTextures=new Map;detailTextures=new Map;reflective=[];environment=null;glassPaneMaterial=null;grilleMaterial=null;groundMaterial=null;detailInstancedMaterial=null;hazeConfigured=!1;softShadowChunk=Fd();routeRoofRange=null;hazeUniforms={params:{value:new Ot(-1e6,-1e6+1,0,1/70)},color:{value:new q(9354214)}};constructor(e={}){this.anisotropy=e.anisotropy??8}get(e){return this.surface(e)}surface(e){let t=this.surfaceMaterials.get(e);return t||(t=this.createSurface(e),this.surfaceMaterials.set(e,t)),t}decal(e){let t=this.decalMaterials.get(e);return t||(t=this.createSurface(e),t.polygonOffset=!0,t.polygonOffsetFactor=-3,t.polygonOffsetUnits=-10,t.name=`decal:${e}`,this.decalMaterials.set(e,t)),t}facade(e){return this.facadeMaterial(e,!1)}facadeInstanced(e){return this.facadeMaterial(e,!0)}get detailInstanced(){if(!this.detailInstancedMaterial){let e=new bi({color:0xffffff,roughness:.9,metalness:0});e.name=`detailInstanced`,this.finish(e,`detail`,{}),this.detailInstancedMaterial=e}return this.detailInstancedMaterial}get glassPane(){if(!this.glassPaneMaterial){let e=new bi({color:new q(Lc.glass).lerp(new q(0xffffff),.25),roughness:.05,metalness:.85,transparent:!0,opacity:.3,depthWrite:!1,envMapIntensity:1.25,polygonOffset:!0,polygonOffsetFactor:-.25*fd.dark,polygonOffsetUnits:-fd.dark});e.name=`glassPane`,this.reflective.push(e),this.finish(e,`glassPane`,{fresnelAlpha:!0}),this.glassPaneMaterial=e}return this.glassPaneMaterial}get grille(){if(!this.grilleMaterial){let e=new bi({map:this.registerTexture(new ti(Dd()),!0,2.5,2.5),roughness:.6,metalness:.2});e.name=`grille`,this.finish(e,`grille`,{}),this.grilleMaterial=e}return this.grilleMaterial}get ground(){if(!this.groundMaterial){let e=this.registerTexture(new ti(Od()),!0,1,1);e.anisotropy=16;let t=new bi({map:e,roughness:.95,metalness:0});t.name=`ground`,this.finish(t,`ground`,{}),this.groundMaterial=t}return this.groundMaterial}setEnvironment(e){this.environment=e;for(let t of this.reflective)t.envMap=e,t.needsUpdate=!0}setGroundHaze(e,t,n=.72){this.hazeUniforms.params.value.set(e,Math.max(t,e+1),n,1/70),this.hazeConfigured=!0}get hasGroundHaze(){return this.hazeConfigured}setGroundHazeColor(e){this.hazeUniforms.color.value.set(e)}warmUp(){for(let e of ud)this.surface(e),this.decal(e);for(let e of dd)this.facade(e),this.facadeInstanced(e);this.glassPane,this.grille,this.ground,this.detailInstanced}dispose(){for(let e of this.ownedMaterials)e.dispose();for(let e of this.textures)e.dispose();this.ownedMaterials.clear(),this.textures.length=0,this.surfaceMaterials.clear(),this.decalMaterials.clear(),this.facadeMaterials.clear(),this.facadeTextures.clear(),this.detailTextures.clear(),this.reflective.length=0,this.glassPaneMaterial=null,this.grilleMaterial=null,this.groundMaterial=null,this.detailInstancedMaterial=null}createSurface(e){let t;switch(e){case`white`:t=new bi({color:Lc.white,map:this.detailTexture(`panels-large`,8,()=>vd({size:1024,seed:11,grain:.012,mottle:.02,seams:{columns:4,rows:4,strength:.13,tone:.034}})),roughness:.88,metalness:0});break;case`panel`:t=new bi({color:Lc.panel,map:this.detailTexture(`panels-small`,4,()=>vd({size:512,seed:23,grain:.012,mottle:.02,seams:{columns:2,rows:4,strength:.08,stagger:!0}})),roughness:.85,metalness:0});break;case`concrete`:t=new bi({color:Lc.concrete,map:this.detailTexture(`concrete`,6,()=>vd({size:512,seed:37,grain:.03,mottle:.05,seams:{columns:2,rows:2,strength:.09},tieHoles:!0})),roughness:.93,metalness:0});break;case`gray`:t=new bi({color:Lc.gray,map:this.fineTexture(),roughness:.8,metalness:0});break;case`dark`:t=new bi({color:Lc.dark,map:this.fineTexture(),roughness:.9,metalness:0});break;case`metal`:t=new bi({color:new q(Lc.metal).multiplyScalar(.8),map:this.detailTexture(`brushed`,1.5,()=>vd({size:256,seed:53,grain:.02,mottle:.015,streaks:.06})),roughness:.55,metalness:.5,envMapIntensity:1.1}),this.reflective.push(t);break;case`red`:t=new bi({color:Lc.red,map:this.fineTexture(),roughness:.75,metalness:0,emissive:Lc.red,emissiveIntensity:.4});break;case`glass`:t=new bi({color:new q(Lc.glass).lerp(new q(0xffffff),.3),roughness:.06,metalness:.9,envMapIntensity:1.15}),this.reflective.push(t)}t.name=`surface:${e}`;let n=fd[e];return n>0&&(t.polygonOffset=!0,t.polygonOffsetFactor=-.25*n,t.polygonOffsetUnits=-n),this.finish(t,`surface`,{}),t}facadeMaterial(e,t){let n=`${e}:${t?`instanced`:`mesh`}`,r=this.facadeMaterials.get(n);if(r)return r;let i=this.facadeTextures.get(e);if(!i){let t=e===`office`?wd(101):e===`glass`?Td(211):Ed(307),n=1/Z.tileBays,r=1/Z.tileFloors;i={color:this.registerTexture(new ti(t.color),!0,n,r),surface:this.registerTexture(new ti(t.surface),!1,n,r)},this.facadeTextures.set(e,i)}return r=new bi({color:0xffffff,map:i.color,roughnessMap:i.surface,metalnessMap:i.surface,roughness:1,metalness:1,envMapIntensity:e===`glass`?1.15:.4}),r.name=`facade:${n}`,this.reflective.push(r),this.finish(r,`facade:${t?`instanced`:`mesh`}`,{instancedFacade:t}),this.facadeMaterials.set(n,r),r}fineTexture(){return this.detailTexture(`fine`,2,()=>vd({size:256,seed:71,grain:.03,mottle:.025}))}detailTexture(e,t,n){let r=this.detailTextures.get(e);return r||(r=this.registerTexture(new ti(n()),!0,1/t,1/t),this.detailTextures.set(e,r)),r}registerTexture(t,n,r,i){return t.wrapS=e,t.wrapT=e,t.repeat.set(r,i),t.colorSpace=n?Le:``,t.anisotropy=this.anisotropy,t.generateMipmaps=!0,t.minFilter=c,t.magFilter=o,t.needsUpdate=!0,this.textures.push(t),t}finish(e,t,n){this.ownedMaterials.add(e),this.reflective.includes(e)&&(e.envMap=this.environment);let r=this.hazeUniforms,i=this.softShadowChunk;e.onBeforeCompile=e=>{e.uniforms.uRfHaze=r.params,e.uniforms.uRfHazeColor=r.color;let t=e.vertexShader;t=t.replace(`#include <common>`,`#include <common>\n${kd}${n.instancedFacade?Id:``}`),t=t.replace(`#include <project_vertex>`,`#include <project_vertex>\n${Ad}`),n.instancedFacade&&(t=t.replace(`#include <uv_vertex>`,`#include <uv_vertex>\n${Ld}`)),e.vertexShader=t;let a=e.fragmentShader;a=a.replace(`#include <common>`,`#include <common>\n${jd}${n.instancedFacade?Id:``}`),a=a.replace(`#include <fog_fragment>`,Md),i&&(a=a.replace(`#include <shadowmap_pars_fragment>`,i)),n.instancedFacade&&(a=a.replace(`#include <color_fragment>`,`#include <color_fragment>
if ( vRfTop > 0.5 ) diffuseColor.rgb = vec3( 0.80, 0.83, 0.87 );`),a=a.replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
if ( vRfTop > 0.5 ) { roughnessFactor = 0.92; metalnessFactor = 0.0; }`)),n.fresnelAlpha&&(a=a.replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
          {
            float rfFacing = saturate( dot( normalize( vViewPosition ), normal ) );
            diffuseColor.a = mix( diffuseColor.a, 0.9, pow( 1.0 - rfFacing, 3.0 ) );
          }`)),e.fragmentShader=a},e.customProgramCacheKey=()=>`rooftop-flow:${t}:${n.fresnelAlpha?`fresnel`:``}`}},zd=.0017,Bd=`
varying vec3 vDirection;

void main() {
  vDirection = position;
  #ifdef RF_ENVIRONMENT
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  #else
    // Rotation only: the dome never moves relative to the camera. z = w pins it to the far plane.
    vec4 clip = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 );
    gl_Position = clip.xyww;
  #endif
}
`,Vd=`
uniform vec3 uZenith;
uniform vec3 uUpper;
uniform vec3 uHorizon;
uniform vec3 uHaze;
uniform vec3 uBelow;
uniform vec3 uSunDirection;
uniform float uSunStrength;
uniform float uCloudAmount;
uniform vec2 uCloudOffset;
uniform sampler2D uNoise;

varying vec3 vDirection;

#include <common>
#include <dithering_pars_fragment>

// Three taps of a pre-baked fractal noise texture: big cloud masses, billows, and fine edge detail.
float cloudNoise( vec2 uv ) {
  return texture2D( uNoise, uv ).r * 0.6
    + texture2D( uNoise, uv * 2.7 + vec2( 0.37, 0.11 ) ).r * 0.28
    + texture2D( uNoise, uv * 7.3 + vec2( 0.71, 0.53 ) ).r * 0.12;
}

void main() {
  vec3 dir = normalize( vDirection );
  float height = dir.y;
  float up = max( height, 0.0 );

  // Deep saturated blue overhead, lighter blue lower down, a pale band at the horizon.
  vec3 sky = mix( uUpper, uZenith, smoothstep( 0.0, 0.7, up ) );
  sky = mix( sky, uHorizon, exp( - up * 6.5 ) );

  // Sun: a broad warm-white bloom of scattered light and a small hot disc.
  float sunDot = max( dot( dir, uSunDirection ), 0.0 );
  float glow = pow( sunDot, 8.0 ) * 0.16 + pow( sunDot, 90.0 ) * 0.4 + pow( sunDot, 900.0 ) * 1.2;
  sky += vec3( 1.0, 0.97, 0.9 ) * glow;
  sky += vec3( 1.0, 0.96, 0.88 ) * smoothstep( 0.99972, 0.99988, sunDot ) * uSunStrength;

  // Clouds live on a virtual flat layer; dividing by the height gives them perspective
  // (large overhead, compressed into bands near the horizon).
  if ( height > 0.0 && uCloudAmount > 0.0 ) {
    vec2 cloudUv = dir.xz / ( height + 0.14 ) * 0.2 + uCloudOffset;
    float shape = cloudNoise( cloudUv );
    // More cover low in the sky, clear blue overhead.
    float cover = mix( 0.585, 0.5, exp( - up * 3.5 ) ) + ( 1.0 - uCloudAmount ) * 0.2;
    float density = smoothstep( cover, cover + 0.075, shape );
    // Cheap self-shadowing: compare against the noise a step towards the sun.
    vec2 towardsSun = normalize( uSunDirection.xz + vec2( 1e-4 ) ) * 0.035;
    float lit = clamp( 0.7 + ( shape - cloudNoise( cloudUv + towardsSun ) ) * 4.5, 0.0, 1.0 );
    vec3 cloud = mix( vec3( 0.7, 0.82, 0.97 ), vec3( 1.05, 1.05, 1.04 ), lit );
    // Thin edges pick up the sky colour, and everything melts into the horizon haze.
    cloud = mix( sky, cloud, 0.45 + 0.55 * density );
    sky = mix( sky, cloud, density * smoothstep( 0.02, 0.11, height ) );
  }

  // The last degrees above the horizon are pure haze (= the scene fog colour).
  sky = mix( sky, uHaze, exp( - up * 26.0 ) );
  // Below the horizon: haze fading to the hazy blue of the city far below.
  if ( height < 0.0 ) sky = mix( uHaze, uBelow, smoothstep( 0.0, -0.55, height ) );

  gl_FragColor = vec4( sky, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
}
`;function Hd(t,n){let r=n>>>0,i=()=>{r=r+0x6d2b79f5>>>0;let e=r;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296},a=new Float32Array(t*t),s=.5,u=0;for(let e=4;e<=128;e*=2){let n=new Float32Array(e*e);for(let e=0;e<n.length;e++)n[e]=i();let r=e/t;for(let i=0;i<t;i++){let o=i*r,c=Math.floor(o),l=o-c,u=l*l*(3-2*l),d=c%e*e,f=(c+1)%e*e;for(let o=0;o<t;o++){let c=o*r,l=Math.floor(c),p=c-l,m=p*p*(3-2*p),h=l%e,g=(l+1)%e,_=n[d+h]*(1-m)+n[d+g]*m,v=n[f+h]*(1-m)+n[f+g]*m;a[i*t+o]+=(_*(1-u)+v*u)*s}}u+=s,s*=.5}let d=new Uint8Array(t*t);for(let e=0;e<d.length;e++)d[e]=Math.max(0,Math.min(255,Math.round(a[e]/u*255)));let f=new Rr(d,t,t,D,l);return f.wrapS=e,f.wrapT=e,f.minFilter=c,f.magFilter=o,f.generateMipmaps=!0,f.needsUpdate=!0,f}var Ud=class{mesh;fog;sunDirection;environment;material;noiseTexture;environmentTarget;cloudOffset=new W(.13,.42);constructor(e){this.sunDirection=new G(Ic[0],Ic[1],Ic[2]).normalize(),this.noiseTexture=Hd(512,4217),this.fog=new gn(Lc.haze,zd),this.material=this.createMaterial(!1),this.mesh=new Fr(new ai(20,20,20),this.material),this.mesh.name=`sky`,this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=10,this.environmentTarget=this.renderEnvironment(e),this.environment=this.environmentTarget.texture}update(e){this.cloudOffset.x+=e*.0016,this.cloudOffset.y+=e*6e-4}dispose(){this.mesh.geometry.dispose(),this.material.dispose(),this.noiseTexture.dispose(),this.environmentTarget.dispose()}createMaterial(e){let t=new vi({name:e?`sky-environment`:`sky`,vertexShader:Bd,fragmentShader:Vd,uniforms:{uZenith:{value:new q(Lc.skyZenith).multiplyScalar(.86)},uUpper:{value:new q(5809906)},uHorizon:{value:new q(Lc.skyHorizon)},uHaze:{value:new q(Lc.haze)},uBelow:{value:new q(e?0xa9c3dc:0x9fc0e2)},uSunDirection:{value:this.sunDirection},uSunStrength:{value:e?4:14},uCloudAmount:{value:e?.75:1},uCloudOffset:{value:this.cloudOffset},uNoise:{value:this.noiseTexture}},side:1,depthWrite:!1,depthTest:!e,fog:!1,dithering:!0});return e?t.defines={RF_ENVIRONMENT:``}:t.depthFunc=3,t}renderEnvironment(e){let t=new _n,n=this.createMaterial(!0),r=new Fr(new ai(40,40,40),n);t.add(r);let i=new Wa(e),a=i.fromScene(t,.02,.1,100);return i.dispose(),r.geometry.dispose(),n.dispose(),a}},Wd=68,Gd=2048,Kd=270,qd=2,Jd=3686400,Yd=4,Xd=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}
`,Zd=`
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 color = (
    texture2D( tSource, vUv + uTexel * vec2( -1.0, -1.0 ) ).rgb +
    texture2D( tSource, vUv + uTexel * vec2( 1.0, -1.0 ) ).rgb +
    texture2D( tSource, vUv + uTexel * vec2( -1.0, 1.0 ) ).rgb +
    texture2D( tSource, vUv + uTexel * vec2( 1.0, 1.0 ) ).rgb ) * 0.25;
  // Clamp the sun disc so a few very hot pixels cannot flicker in the blur.
  color = min( color, vec3( 6.0 ) );
  float brightness = max( color.r, max( color.g, color.b ) );
  float soft = clamp( brightness - uThreshold + uKnee, 0.0, 2.0 * uKnee );
  soft = soft * soft / ( 4.0 * uKnee + 1e-4 );
  float contribution = max( soft, brightness - uThreshold ) / max( brightness, 1e-4 );
  gl_FragColor = vec4( color * contribution, 1.0 );
}
`,Qd=`
uniform sampler2D tSource;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D( tSource, vUv ).rgb * 4.0;
  sum += texture2D( tSource, vUv + uTexel * vec2( -1.0, -1.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 1.0, -1.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( -1.0, 1.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 1.0, 1.0 ) ).rgb;
  gl_FragColor = vec4( sum * 0.125, 1.0 );
}
`,$d=`
uniform sampler2D tSource;
uniform sampler2D tDetail;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D( tSource, vUv + uTexel * vec2( -2.0, 0.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 2.0, 0.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 0.0, -2.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 0.0, 2.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( -1.0, 1.0 ) ).rgb * 2.0;
  sum += texture2D( tSource, vUv + uTexel * vec2( 1.0, 1.0 ) ).rgb * 2.0;
  sum += texture2D( tSource, vUv + uTexel * vec2( -1.0, -1.0 ) ).rgb * 2.0;
  sum += texture2D( tSource, vUv + uTexel * vec2( 1.0, -1.0 ) ).rgb * 2.0;
  gl_FragColor = vec4( sum / 12.0 + texture2D( tDetail, vUv ).rgb, 1.0 );
}
`,ef=`
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uBloomStrength;
varying vec2 vUv;
#include <common>
#include <dithering_pars_fragment>
void main() {
  vec3 color = texture2D( tScene, vUv ).rgb + texture2D( tBloom, vUv ).rgb * uBloomStrength;
  gl_FragColor = vec4( color, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
}
`,tf=class{renderer;scene;materials;sky;sun;hemisphere;sunDirection;shadowRight=new G;shadowUp=new G;scratch=new G;bloomEnabled=!1;bloomSupported;bloom=null;postScene=new _n;postCamera=new ra(-1,1,1,-1,0,1);postMesh;prefilterMaterial;downMaterial;upMaterial;compositeMaterial;stats={drawCalls:0,triangles:0};drawingBufferSize=new W;disposed=!1;constructor(e){this.renderer=new Pc({canvas:e,antialias:!0,alpha:!1,stencil:!1,powerPreference:`high-performance`}),this.renderer.outputColorSpace=Le,this.renderer.toneMapping=7,this.renderer.toneMappingExposure=1.06,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=1,this.renderer.info.autoReset=!1,this.materials=new Rd({anisotropy:Math.min(8,this.renderer.capabilities.getMaxAnisotropy())}),this.scene=new _n,this.sky=new Ud(this.renderer),this.scene.add(this.sky.mesh),this.scene.fog=this.sky.fog,this.scene.background=this.sky.fog.color.clone(),this.materials.setEnvironment(this.sky.environment),this.sunDirection=this.sky.sunDirection.clone(),this.sun=new aa(0xffe1a0,3.45),this.sun.name=`sun`,this.sun.castShadow=!0;let t=this.sun.shadow;t.mapSize.set(Gd,Gd),t.camera.left=-68,t.camera.right=Wd,t.camera.top=Wd,t.camera.bottom=-68,t.camera.near=1,t.camera.far=530,t.camera.updateProjectionMatrix(),t.bias=-2e-6,t.normalBias=.002,t.radius=1,this.scene.add(this.sun),this.scene.add(this.sun.target),this.shadowRight.crossVectors(new G(0,1,0),this.sunDirection).normalize(),this.shadowUp.crossVectors(this.sunDirection,this.shadowRight).normalize(),this.updateShadowFocus({x:0,y:0,z:0}),this.hemisphere=new Wi(9815807,0xc6dae6,2.6),this.hemisphere.name=`sky-light`,this.scene.add(this.hemisphere);let n=this.renderer.getContext();this.bloomSupported=n.getExtension(`EXT_color_buffer_float`)!==null||n.getExtension(`EXT_color_buffer_half_float`)!==null;let r=new dr;r.setAttribute(`position`,new $n([-1,-1,0,3,-1,0,-1,3,0],3)),r.setAttribute(`uv`,new $n([0,0,2,0,0,2],2));let i={vertexShader:Xd,depthTest:!1,depthWrite:!1,toneMapped:!1,fog:!1};this.prefilterMaterial=new vi({...i,name:`bloom-prefilter`,fragmentShader:Zd,uniforms:{tSource:{value:null},uTexel:{value:new W},uThreshold:{value:1},uKnee:{value:.18}}}),this.downMaterial=new vi({...i,name:`bloom-down`,fragmentShader:Qd,uniforms:{tSource:{value:null},uTexel:{value:new W}}}),this.upMaterial=new vi({...i,name:`bloom-up`,fragmentShader:$d,uniforms:{tSource:{value:null},tDetail:{value:null},uTexel:{value:new W}}}),this.compositeMaterial=new vi({...i,name:`bloom-composite`,fragmentShader:ef,uniforms:{tScene:{value:null},tBloom:{value:null},uBloomStrength:{value:.11}},toneMapped:!0,dithering:!0}),this.postMesh=new Fr(r,this.compositeMaterial),this.postMesh.frustumCulled=!1,this.postScene.add(this.postMesh),this.resize(e.clientWidth||e.width||1280,e.clientHeight||e.height||720)}resize(e,t){let n=Math.max(1,Math.floor(e)),r=Math.max(1,Math.floor(t)),i=Math.min(globalThis.devicePixelRatio||1,qd),a=n*r*i*i;a>Jd&&(i*=Math.sqrt(Jd/a)),this.renderer.setPixelRatio(i),this.renderer.setSize(n,r,!0)}setBloom(e){this.bloomEnabled=e&&this.bloomSupported,this.bloomEnabled||this.disposeBloom()}get bloomActive(){return this.bloomEnabled}updateShadowFocus(e){let t=136/Gd,n=this.scratch.set(e.x,e.y,e.z),r=Math.round(n.dot(this.shadowRight)/t)*t,i=Math.round(n.dot(this.shadowUp)/t)*t,a=Math.round(n.dot(this.sunDirection)),o=this.sun.target.position;o.set(0,0,0).addScaledVector(this.shadowRight,r).addScaledVector(this.shadowUp,i).addScaledVector(this.sunDirection,a),this.sun.position.copy(o).addScaledVector(this.sunDirection,Kd),this.sun.target.updateMatrixWorld(),this.sun.updateMatrixWorld()}render(e,t){if(this.disposed)return;this.sky.update(t);let n=this.renderer.info;if(n.reset(),this.bloomEnabled){let t=this.ensureBloom();this.renderer.setRenderTarget(t.sceneTarget),this.renderer.render(this.scene,e),this.renderBloom(t)}else this.renderer.setRenderTarget(null),this.renderer.render(this.scene,e);this.stats.drawCalls=n.render.calls,this.stats.triangles=n.render.triangles}getFrameStats(){return this.stats}precompile(e){this.disposed||(this.renderer.setRenderTarget(this.bloomEnabled?this.ensureBloom().sceneTarget:null),this.renderer.compile(this.scene,e),this.renderer.setRenderTarget(null))}dispose(){this.disposed||(this.disposed=!0,this.disposeBloom(),this.prefilterMaterial.dispose(),this.downMaterial.dispose(),this.upMaterial.dispose(),this.compositeMaterial.dispose(),this.postMesh.geometry.dispose(),this.scene.remove(this.sky.mesh,this.sun,this.sun.target,this.hemisphere),this.sun.shadow.dispose(),this.sun.dispose(),this.hemisphere.dispose(),this.sky.dispose(),this.materials.dispose(),this.renderer.renderLists.dispose(),this.renderer.dispose())}ensureBloom(){let e=this.renderer.getDrawingBufferSize(this.drawingBufferSize),t=Math.max(2,Math.floor(e.x)),n=Math.max(2,Math.floor(e.y));if(this.bloom&&this.bloom.width===t&&this.bloom.height===n)return this.bloom;this.disposeBloom();let r=new At(t,n,{type:g,samples:Math.min(4,this.renderer.capabilities.maxSamples),depthBuffer:!0,stencilBuffer:!1,minFilter:o,magFilter:o,generateMipmaps:!1});r.texture.name=`scene-hdr`;let i=e=>new At(Math.max(1,t>>e),Math.max(1,n>>e),{type:g,depthBuffer:!1,stencilBuffer:!1,minFilter:o,magFilter:o,generateMipmaps:!1}),a=[];for(let e=1;e<=Yd;e++)a.push(i(e));let s=[];for(let e=2;e<Yd;e++)s.push(i(e));return this.bloom={sceneTarget:r,downTargets:a,upTargets:s,width:t,height:n},this.bloom}disposeBloom(){if(this.bloom){this.bloom.sceneTarget.dispose();for(let e of this.bloom.downTargets)e.dispose();for(let e of this.bloom.upTargets)e.dispose();this.bloom=null}}drawPass(e,t){this.postMesh.material=e,this.renderer.setRenderTarget(t),this.renderer.render(this.postScene,this.postCamera)}renderBloom(e){let{sceneTarget:t,downTargets:n,upTargets:r}=e,i=this.prefilterMaterial.uniforms;i.tSource.value=t.texture,i.uTexel.value.set(1/t.width,1/t.height),this.drawPass(this.prefilterMaterial,n[0]);let a=this.downMaterial.uniforms;for(let e=1;e<n.length;e++){let t=n[e-1];a.tSource.value=t.texture,a.uTexel.value.set(1/t.width,1/t.height),this.drawPass(this.downMaterial,n[e])}let o=this.upMaterial.uniforms,s=n[n.length-1];for(let e=r.length-1;e>=0;e--){let t=r[e];o.tSource.value=s.texture,o.tDetail.value=n[e+1].texture,o.uTexel.value.set(.5/s.width,.5/s.height),this.drawPass(this.upMaterial,t),s=t}let c=this.compositeMaterial.uniforms;c.tScene.value=t.texture,c.tBloom.value=s.texture,this.drawPass(this.compositeMaterial,null)}};function nf(e){(!Number.isFinite(e)||e<0)&&(e=0);let t=Math.floor(e/10),n=t%100,r=Math.floor(t/100),i=r%60;return`${Math.floor(r/60)}:${String(i).padStart(2,`0`)}.${String(n).padStart(2,`0`)}`}var rf=2600,af=170,of=.82;function sf(e,t,n){let r=document.createElement(e);return r.className=t,n!==void 0&&(r.textContent=n),r}function cf(e,t){e.replaceChildren();let n=/\[([^[\]]+)\]/g,r=0;for(let i=n.exec(t);i!==null;i=n.exec(t))i.index>r&&e.append(t.slice(r,i.index)),e.append(sf(`kbd`,`key`,i[1])),r=i.index+i[0].length;r<t.length&&e.append(t.slice(r))}function lf(e){e.style.transition=`none`,e.classList.remove(`is-visible`),e.offsetWidth,e.style.transition=``}var uf=class{element;shownText=null;pendingSwap=null;constructor(e){this.element=e}set(e){let t=e===null||e===``?null:e;if(t===this.shownText)return;let n=this.shownText!==null;this.shownText=t,this.pendingSwap!==null&&(window.clearTimeout(this.pendingSwap),this.pendingSwap=null),t===null?this.element.classList.remove(`is-visible`):n?(this.element.classList.remove(`is-visible`),this.pendingSwap=window.setTimeout(()=>{this.pendingSwap=null,cf(this.element,t),this.element.classList.add(`is-visible`)},af)):(cf(this.element,t),this.element.classList.add(`is-visible`))}clear(){this.pendingSwap!==null&&(window.clearTimeout(this.pendingSwap),this.pendingSwap=null),this.shownText=null,lf(this.element)}},df=class{layer;timerValue;toast;toastLabel;toastTime;pips;speedValue;speedBar;speedFill;flashElement;hint;prompt;visible=!1;lastTimerCentis=-1;lastSpeedTenths=-1;lastBarPermille=-1;lastFast=!1;lastProgressIndex=-1;lastProgressTotal=-1;toastTimeout=null;flashAnimation=null;constructor(e){e.classList.add(`hud`),e.setAttribute(`aria-hidden`,`true`),e.replaceChildren(),this.layer=sf(`div`,`hud__layer`);let t=sf(`div`,`hud__crosshair`),n=sf(`div`,`hud__timer`);this.timerValue=sf(`span`,`hud__timer-value`,nf(0)),n.append(this.timerValue),this.toast=sf(`div`,`hud__toast`);let r=sf(`span`,`hud__toast-tag`,`Checkpoint`),i=sf(`span`,`hud__toast-body`);this.toastLabel=sf(`span`,`hud__toast-label`),this.toastTime=sf(`span`,`hud__toast-time`),i.append(this.toastLabel,this.toastTime),this.toast.append(r,i);let a=sf(`div`,`hud__hint`),o=sf(`div`,`hud__prompt`);this.hint=new uf(a),this.prompt=new uf(o);let s=sf(`div`,`hud__corner`);this.pips=sf(`div`,`hud__pips`);let c=sf(`div`,`hud__speed`);this.speedValue=sf(`span`,`hud__speed-value`,`0.0`);let l=sf(`span`,`hud__speed-unit`,`m/s`);this.speedBar=sf(`span`,`hud__speed-bar`),this.speedFill=sf(`span`,`hud__speed-fill`),this.speedBar.append(this.speedFill),c.append(this.speedValue,l,this.speedBar),s.append(this.pips,c),this.layer.append(t,n,this.toast,a,o,s),this.flashElement=sf(`div`,`hud__flash`),e.append(this.layer,this.flashElement)}setVisible(e){e!==this.visible&&(this.visible=e,this.layer.classList.toggle(`is-visible`,e))}setTimer(e){let t=Number.isFinite(e)&&e>0?Math.floor(e/10):0;t!==this.lastTimerCentis&&(this.lastTimerCentis=t,this.timerValue.textContent=nf(e))}setSpeed(e,t){let n=Number.isFinite(e)?Math.max(0,e):0,r=Math.round(n*10);r!==this.lastSpeedTenths&&(this.lastSpeedTenths=r,this.speedValue.textContent=(r/10).toFixed(1));let i=t>0?Math.min(1,n/t):0,a=Math.round(i*1e3);a!==this.lastBarPermille&&(this.lastBarPermille=a,this.speedFill.style.transform=`scaleX(${a/1e3})`);let o=i>=of;o!==this.lastFast&&(this.lastFast=o,this.speedBar.classList.toggle(`is-fast`,o))}setProgress(e,t){let n=Math.max(0,Math.floor(t)),r=Math.floor(e);if(r===this.lastProgressIndex&&n===this.lastProgressTotal)return;if(n!==this.lastProgressTotal){let e=[];for(let t=0;t<n;t++)e.push(sf(`span`,`hud__pip`));this.pips.replaceChildren(...e)}this.lastProgressIndex=r,this.lastProgressTotal=n;let i=this.pips.children;for(let e=0;e<i.length;e++){let t=i[e];t.classList.toggle(`is-reached`,e<=r),t.classList.toggle(`is-current`,e===r)}}showCheckpoint(e,t){this.toastLabel.textContent=e,this.toastTime.textContent=nf(t),this.toast.classList.remove(`is-visible`),this.toast.offsetWidth,this.toast.classList.add(`is-visible`),this.toastTimeout!==null&&window.clearTimeout(this.toastTimeout),this.toastTimeout=window.setTimeout(()=>{this.toastTimeout=null,this.toast.classList.remove(`is-visible`)},rf)}clearTransient(){this.toastTimeout!==null&&(window.clearTimeout(this.toastTimeout),this.toastTimeout=null),lf(this.toast),this.hint.clear(),this.prompt.clear()}setHint(e){this.hint.set(e)}setActionPrompt(e){this.prompt.set(e)}flash(e){this.flashAnimation?.cancel(),this.flashElement.classList.toggle(`hud__flash--dark`,e===`finish`);let t=window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches??!1,n=e===`respawn`?[{opacity:t?.6:1},{opacity:0}]:[{opacity:0},{opacity:t?.3:.55,offset:.22},{opacity:0}];this.flashAnimation=this.flashElement.animate(n,{duration:e===`respawn`?520:900,easing:`ease-out`})}},ff=.2;function pf(e){try{return globalThis.localStorage?.getItem(e)??null}catch{return null}}function mf(e,t){try{globalThis.localStorage?.setItem(e,t)}catch{}}function hf(e,t,n,r){return typeof e!=`number`||!Number.isFinite(e)?r:Math.min(n,Math.max(t,e))}function gf(e,t){return typeof e==`boolean`?e:t}function _f(e,t){let n=typeof e==`object`&&e?e:{},r=hf(n.sensitivity,ff,3,t.sensitivity),i=hf(n.volume,0,1,t.volume);return{sensitivity:Math.round(r*100)/100,reduceMotion:gf(n.reduceMotion,t.reduceMotion),volume:Math.round(i*100)/100,bloom:gf(n.bloom,t.bloom)}}function vf(e,t){return e.sensitivity===t.sensitivity&&e.reduceMotion===t.reduceMotion&&e.volume===t.volume&&e.bloom===t.bloom}var yf=class{current;listeners=new Set;constructor(){let e=null,t=pf(zc.settings);if(t!==null)try{e=JSON.parse(t)}catch{e=null}this.current=_f(e,Rc)}get(){return this.current}set(e){let t=_f({...this.current,...e},this.current);if(!vf(t,this.current)){this.current=t,mf(zc.settings,JSON.stringify(t));for(let e of[...this.listeners])e(t)}}subscribe(e){return this.listeners.add(e),()=>{this.listeners.delete(e)}}};function bf(){let e=pf(zc.bestTime);if(e===null)return null;let t=Number(e);return Number.isFinite(t)&&t>0?t:null}function xf(e){if(!Number.isFinite(e)||e<=0)return;let t=Math.round(e),n=bf();n!==null&&n<=t||mf(zc.bestTime,String(t))}var Sf={main:0,pause:350,finish:700},Cf=[{keys:[`W`,`A`,`S`,`D`],action:`Move`},{keys:[`Mouse`],action:`Look around`},{keys:[`Shift`],action:`Sprint`},{keys:[`Space`],action:`Jump`},{keys:[`C`,`Ctrl`],separator:`/`,action:`Slide`},{keys:[`E`],action:`Vault / interact`},{keys:[`R`],action:`Restart from checkpoint`},{keys:[`Esc`],action:`Pause / unlock mouse`}],wf=[{name:`Wall run`,text:`Run or jump off the end of a red plank: the red wall carries you across.`},{name:`Ledge grab`,text:`Jump into a ledge to pull yourself up onto it.`},{name:`Slide key`,text:`Use C. Ctrl slides too, but Ctrl + W is the browser shortcut that closes the tab.`}],Tf=`button:not([disabled]):not([tabindex="-1"]), input:not([disabled])`,Ef=`.btn, .segmented__option, .slider`;function Q(e,t,n){let r=document.createElement(e);return r.className=t,n!==void 0&&(r.textContent=n),r}var Df=class{root;settings;callbacks;screen=null;subView=null;sections;notice;subViewOpener=null;bestRow;bestValue;finishTime;finishBadge;finishBestValue;finishDeltaLabel;finishDeltaValue;finishPreviousValue;finishDeltaRow;sensitivityInput;sensitivityValue;volumeInput;volumeValue;motionControl;bloomControl;armedKeys=new Set;keyLockUntil=0;quietFocus=!1;hoveredControl=null;lastPointerX=NaN;lastPointerY=NaN;unsubscribeSettings;constructor(e,t,n){this.root=e,this.settings=t,this.callbacks=n,e.classList.add(`menu`),e.setAttribute(`role`,`dialog`),e.setAttribute(`aria-modal`,`true`),e.replaceChildren();let r=Q(`div`,`menu__scrim`);r.setAttribute(`aria-hidden`,`true`),r.append(Q(`div`,`menu__sheet`),Q(`div`,`menu__edge`)),this.sections={main:this.buildMainScreen(),pause:this.buildPauseScreen(),finish:this.buildFinishScreen(),controls:this.buildControlsScreen(),settings:this.buildSettingsScreen()},this.notice=Q(`p`,`menu__notice`),this.notice.setAttribute(`role`,`status`);let i=Q(`div`,`menu__column`);i.append(...Object.values(this.sections),this.notice),e.append(r,i,this.buildKeyLegend()),this.syncSettingsControls(),this.unsubscribeSettings=this.settings.subscribe(()=>this.syncSettingsControls()),window.addEventListener(`keydown`,this.onKeyDown,!0),window.addEventListener(`keyup`,this.onKeyUp,!0),e.addEventListener(`pointermove`,this.onPointerMove),e.addEventListener(`pointerleave`,()=>{this.hoveredControl=null}),e.addEventListener(`focusin`,e=>{!this.quietFocus&&e.target instanceof HTMLElement&&e.target.matches(Ef)&&e.target.matches(`:focus-visible`)&&this.playSound(`hover`)}),this.render()}get current(){return this.screen}get subScreen(){return this.subView}showMain(){let e=bf();this.bestRow.hidden=e===null,e!==null&&(this.bestValue.textContent=nf(e)),this.open(`main`)}showPause(){this.open(`pause`)}showFinish(e){let{timeMs:t,previousBestMs:n,isNewBest:r}=e;if(this.finishTime.textContent=nf(t),this.finishBadge.hidden=!r,r)this.finishBestValue.textContent=nf(t),this.finishDeltaRow.hidden=n===null,n!==null&&(this.finishDeltaLabel.textContent=`Previous best`,this.finishPreviousValue.textContent=nf(n),this.finishDeltaValue.textContent=`\u2212${nf(Math.max(0,n-t))}`);else{let e=n??t;this.finishBestValue.textContent=nf(e),this.finishDeltaRow.hidden=!1,this.finishDeltaLabel.textContent=`Behind best`,this.finishPreviousValue.textContent=``,this.finishDeltaValue.textContent=`+${nf(Math.max(0,t-e))}`}this.finishDeltaValue.classList.toggle(`stat__value--gain`,r),this.open(`finish`)}hide(){if(this.screen===null)return;this.screen=null,this.subView=null,this.subViewOpener=null,this.armedKeys.clear(),this.setNotice(null);let e=document.activeElement;e instanceof HTMLElement&&this.root.contains(e)&&e.blur(),this.render()}dispose(){this.hide(),window.removeEventListener(`keydown`,this.onKeyDown,!0),window.removeEventListener(`keyup`,this.onKeyUp,!0),this.root.removeEventListener(`pointermove`,this.onPointerMove),this.unsubscribeSettings()}setNotice(e){let t=e===null||e===``?null:e;t!==null&&(this.notice.textContent=t),this.notice.classList.toggle(`is-visible`,t!==null)}open(e){this.screen!==null&&this.screen!==e&&this.setNotice(null);let t=this.screen===e&&this.subView===null;this.screen=e,this.subView=null,this.subViewOpener=null,this.render(),t||(this.armedKeys.clear(),this.keyLockUntil=performance.now()+Sf[e],e===`finish`?this.focusQuietly(this.sections.finish):this.focusFirstControl())}openSubView(e,t,n){this.screen!==null&&this.screen!==`finish`&&(this.subView=e,this.subViewOpener=t,this.render(),n?this.focusFirstControl():this.focusQuietly(this.sections[e]))}closeSubView(){if(this.subView===null)return;let e=this.subViewOpener;this.subView=null,this.subViewOpener=null,this.render(),e===null?this.focusFirstControl():this.focusQuietly(e)}activeSection(){return this.screen===null?null:this.sections[this.subView??this.screen]}render(){let e=this.activeSection();this.root.classList.remove(`is-pointer-live`),this.hoveredControl=null;for(let t of Object.values(this.sections))t.hidden=t!==e;let t=this.screen!==null;this.root.classList.toggle(`is-open`,t),this.root.inert=!t,t&&(this.root.dataset.screen=this.screen,this.root.dataset.view=this.subView??`root`,this.root.setAttribute(`aria-label`,{main:`Rooftop Flow main menu`,pause:`Paused`,finish:`Level complete`,controls:`Controls`,settings:`Settings`}[this.subView??this.screen]))}focusableControls(){let e=this.activeSection();return e===null?[]:Array.from(e.querySelectorAll(Tf))}focusQuietly(e){e!==void 0&&(this.quietFocus=!0,e.focus({preventScroll:!0}),this.quietFocus=!1)}focusFirstControl(){this.focusQuietly(this.focusableControls()[0])}moveFocus(e){let t=this.focusableControls();if(t.length===0)return;let n=t.indexOf(document.activeElement),r;r=n===-1?e===1?0:t.length-1:(n+e+t.length)%t.length,this.root.classList.remove(`is-pointer-live`),t[r].focus({preventScroll:!0})}onKeyDown=e=>{if(this.screen===null)return;let t=e.code===`Enter`||e.code===`NumpadEnter`;if(t||e.code===`Space`){if(e.repeat||performance.now()<this.keyLockUntil){e.preventDefault();return}this.armedKeys.add(e.code);let n=document.activeElement,r=n instanceof HTMLElement&&this.root.contains(n)&&n.matches(Tf);if(t&&!r){let t=this.activeSection()?.querySelector(`.btn--primary`);t&&(e.preventDefault(),t.click())}}else switch(e.code){case`Escape`:this.subView!==null&&(e.preventDefault(),e.stopImmediatePropagation(),this.callbacks.onUiSound?.(`click`),this.closeSubView());break;case`ArrowDown`:e.preventDefault(),this.moveFocus(1);break;case`ArrowUp`:e.preventDefault(),this.moveFocus(-1)}};onKeyUp=e=>{this.screen!==null&&(e.code===`Space`&&!this.armedKeys.has(`Space`)&&e.preventDefault(),this.armedKeys.delete(e.code))};playSound(e){this.callbacks.onUiSound?.(e)}onPointerMove=e=>{if(e.screenX===this.lastPointerX&&e.screenY===this.lastPointerY)return;this.lastPointerX=e.screenX,this.lastPointerY=e.screenY,this.root.classList.add(`is-pointer-live`);let t=e.target instanceof Element?e.target.closest(Ef):null;t!==this.hoveredControl&&(this.hoveredControl=t,t!==null&&(this.playSound(`hover`),t.classList.contains(`btn`)&&this.focusQuietly(t)))};createButton(e,t,n=`default`){let r=Q(`button`,`btn btn--${n}`);r.type=`button`;let i=Q(`span`,`btn__arrow`);return i.setAttribute(`aria-hidden`,`true`),r.append(Q(`span`,`btn__label`,e),i),r.addEventListener(`click`,e=>{this.playSound(`click`),t(r,e.detail===0)}),r}createButtonList(...e){let t=Q(`div`,`btn-list`);return t.append(...e),t}createBackButton(){let e=this.createButton(`Back`,()=>this.closeSubView());return e.classList.add(`btn--back`),e}createScreen(e,t,n){let r=Q(`section`,`screen screen--${e}`);return r.tabIndex=-1,r.append(Q(`h2`,n?`screen__title screen__title--large`:`screen__title`,t)),r}buildMainScreen(){let e=Q(`section`,`screen screen--main`);e.tabIndex=-1;let t=Q(`h1`,`wordmark`);t.setAttribute(`aria-label`,`Rooftop Flow`);let n=Q(`span`,`wordmark__top`,`ROOFTOP`),r=Q(`span`,`wordmark__bottom`),i=Q(`span`,`wordmark__streaks`);i.append(Q(`i`,``),Q(`i`,``),Q(`i`,``)),r.append(Q(`span`,`wordmark__flow`,`FLOW`),i);for(let e of[n,r])e.setAttribute(`aria-hidden`,`true`);t.append(n,r);let a=Q(`p`,`tagline`,`Run the skyline. Never lose your momentum.`),o=this.createButtonList(this.createButton(`Start Game`,()=>this.callbacks.onStart(),`primary`),this.createButton(`Controls`,(e,t)=>this.openSubView(`controls`,e,t)),this.createButton(`Settings`,(e,t)=>this.openSubView(`settings`,e,t)));return this.bestRow=Q(`div`,`best`),this.bestRow.hidden=!0,this.bestValue=Q(`span`,`best__value`),this.bestRow.append(Q(`span`,`best__label`,`Best time`),this.bestValue),e.append(t,a,o,this.bestRow),e}buildPauseScreen(){let e=this.createScreen(`pause`,`Paused`,!0);return e.append(this.createButtonList(this.createButton(`Resume`,()=>this.callbacks.onResume(),`primary`),this.createButton(`Restart from Checkpoint`,()=>this.callbacks.onRestartCheckpoint()),this.createButton(`Restart Run`,()=>this.callbacks.onRestartRun()),this.createButton(`Controls`,(e,t)=>this.openSubView(`controls`,e,t)),this.createButton(`Settings`,(e,t)=>this.openSubView(`settings`,e,t)),this.createButton(`Main Menu`,()=>this.callbacks.onQuitToMenu()))),e}buildFinishScreen(){let e=Q(`section`,`screen screen--finish`);e.tabIndex=-1;let t=Q(`h2`,`finish__heading`,`Level complete`),n=Q(`div`,`finish__time-row`);this.finishTime=Q(`div`,`finish__time`,nf(0)),this.finishBadge=Q(`span`,`badge`,`New best`),this.finishBadge.hidden=!0,n.append(this.finishTime,this.finishBadge);let r=Q(`div`,`finish__stats`),i=Q(`div`,`stat`);this.finishBestValue=Q(`span`,`stat__value`),i.append(Q(`span`,`stat__label`,`Best time`),this.finishBestValue),this.finishDeltaRow=Q(`div`,`stat`),this.finishDeltaLabel=Q(`span`,`stat__label`);let a=Q(`span`,`stat__group`);this.finishPreviousValue=Q(`span`,`stat__value stat__value--muted`),this.finishDeltaValue=Q(`span`,`stat__value`),a.append(this.finishPreviousValue,this.finishDeltaValue),this.finishDeltaRow.append(this.finishDeltaLabel,a),r.append(i,this.finishDeltaRow);let o=this.createButtonList(this.createButton(`Restart`,()=>this.callbacks.onRestartRun(),`primary`),this.createButton(`Main Menu`,()=>this.callbacks.onQuitToMenu()));return e.append(t,n,r,o),e}buildControlsScreen(){let e=this.createScreen(`controls`,`Controls`,!1),t=Q(`dl`,`controls`);for(let e of Cf){let n=Q(`dt`,`controls__keys`);e.keys.forEach((t,r)=>{r>0&&e.separator&&n.append(Q(`span`,`controls__separator`,e.separator)),n.append(Q(`kbd`,`key`,t))}),t.append(n,Q(`dd`,`controls__action`,e.action))}let n=Q(`div`,`techniques`);for(let e of wf){let t=Q(`p`,`technique`);t.append(Q(`strong`,`technique__name`,e.name),e.text),n.append(t)}return e.append(t,n,this.createButtonList(this.createBackButton())),e}buildSettingsScreen(){let e=this.createScreen(`settings`,`Settings`,!1),t=Q(`div`,`settings`),n=this.createSliderRow(`Mouse sensitivity`,ff,3,.05);this.sensitivityInput=n.input,this.sensitivityValue=n.value,this.sensitivityInput.addEventListener(`input`,()=>{this.settings.set({sensitivity:Number(this.sensitivityInput.value)})}),this.motionControl=this.createSegmented(`Camera motion`,`Full`,`Reduced`,e=>{this.settings.set({reduceMotion:e})});let r=this.createToggleRow(`Camera motion`,`Reduced tones down head bob, roll, wall-run tilt and the speed zoom.`,this.motionControl.element),i=this.createSliderRow(`Volume`,0,100,1);this.volumeInput=i.input,this.volumeValue=i.value,this.volumeInput.addEventListener(`input`,()=>{this.settings.set({volume:Number(this.volumeInput.value)/100})}),this.volumeInput.addEventListener(`change`,()=>this.playSound(`click`)),this.bloomControl=this.createSegmented(`Bloom`,`On`,`Off`,e=>{this.settings.set({bloom:!e})});let a=this.createToggleRow(`Bloom`,`A soft glow on sunlit surfaces.`,this.bloomControl.element);t.append(n.row,r,i.row,a);let o=this.createButton(`Reset to defaults`,()=>this.settings.set({...Rc}));o.classList.add(`btn--text`);let s=this.createButtonList(this.createBackButton(),o);return s.classList.add(`btn-list--row`),e.append(t,s),e}createSliderRow(e,t,n,r){let i=Q(`label`,`setting setting--slider`),a=Q(`span`,`setting__head`),o=Q(`span`,`setting__value`);a.append(Q(`span`,`setting__label`,e),o);let s=Q(`input`,`slider`);return s.type=`range`,s.min=String(t),s.max=String(n),s.step=String(r),s.setAttribute(`aria-label`,e),i.append(a,s),{row:i,input:s,value:o}}createToggleRow(e,t,n){let r=Q(`div`,`setting setting--toggle`),i=Q(`div`,`setting__text`);return i.append(Q(`span`,`setting__label`,e),Q(`span`,`setting__description`,t)),r.append(i,n),r}createSegmented(e,t,n,r){let i=Q(`div`,`segmented`);i.setAttribute(`role`,`radiogroup`),i.setAttribute(`aria-label`,e);let a=[t,n].map(e=>{let t=Q(`button`,`segmented__option`,e);return t.type=`button`,t.setAttribute(`role`,`radio`),t});i.append(...a);let o=e=>{a.forEach((t,n)=>{let r=n===1===e;t.setAttribute(`aria-checked`,String(r)),t.classList.toggle(`is-selected`,r),t.tabIndex=r?0:-1})},s=(e,t)=>{a[e].classList.contains(`is-selected`)||(this.playSound(`click`),r(e===1)),t&&a[e].focus({preventScroll:!0})};return a.forEach((e,t)=>{e.addEventListener(`click`,()=>s(t,!1)),e.addEventListener(`keydown`,e=>{(e.code===`ArrowLeft`||e.code===`ArrowRight`)&&(e.preventDefault(),s(+(e.code===`ArrowRight`),!0))})}),{element:i,sync:o}}syncSettingsControls(){let e=this.settings.get();this.sensitivityInput.value=String(e.sensitivity),this.sensitivityValue.textContent=`${e.sensitivity.toFixed(2)}\u00d7`,this.setSliderFill(this.sensitivityInput,(e.sensitivity-ff)/(3-ff));let t=Math.round(e.volume*100);this.volumeInput.value=String(t),this.volumeValue.textContent=`${t}%`,this.setSliderFill(this.volumeInput,e.volume),this.motionControl.sync(e.reduceMotion),this.bloomControl.sync(!e.bloom)}setSliderFill(e,t){e.style.setProperty(`--fill`,`${(Math.min(1,Math.max(0,t))*100).toFixed(1)}%`)}buildKeyLegend(){let e=Q(`div`,`menu__legend`);e.setAttribute(`aria-hidden`,`true`);for(let t of[{keys:[`↑`,`↓`],label:`Navigate`},{keys:[`Enter`],label:`Select`},{keys:[`Esc`],label:`Back`,subScreenOnly:!0}]){let n=Q(`span`,t.subScreenOnly?`legend legend--sub`:`legend`);for(let e of t.keys)n.append(Q(`kbd`,`key key--small`,e));n.append(Q(`span`,`legend__label`,t.label)),e.append(n)}return e}};function Of(e,t,n,r){return e.x+n>=r.min[0]&&e.x-n<=r.max[0]&&e.y+t>=r.min[1]&&e.y<=r.max[1]&&e.z+n>=r.min[2]&&e.z-n<=r.max[2]}function kf(e){let t=e.sectionKillY;return e.checkpoints.map((n,r)=>{let i=Array.isArray(t)?t[r]:void 0;return typeof i==`number`&&Number.isFinite(i)?Math.max(e.killY,i):e.killY})}var Af=class{layout;checkpoints;killHeights;halfWidth=Vc.radius;active=0;finishReached=!1;result={reached:null,finished:!1,fell:!1,hint:null};constructor(e){if(e.checkpoints.length===0)throw Error(`A level needs at least one checkpoint (the start).`);this.layout=e,this.checkpoints=[...e.checkpoints].sort((e,t)=>e.index-t.index);let t=kf(e);this.killHeights=this.checkpoints.map(n=>t[e.checkpoints.indexOf(n)]??e.killY)}get activeIndex(){return this.checkpoints[this.active].index}get activeCheckpoint(){return this.checkpoints[this.active]}get respawnPoint(){return this.checkpoints[this.active].spawn}get killHeight(){return this.killHeights[this.active]}get finished(){return this.finishReached}reset(){this.active=0,this.finishReached=!1}update(e,t){let n=this.result;if(n.reached=null,n.finished=!1,n.fell=e.y<this.killHeights[this.active],n.hint=null,n.fell)return n;for(let r=this.checkpoints.length-1;r>this.active;r--){let i=this.checkpoints[r];if(Of(e,t,this.halfWidth,i.trigger)){this.active=r,n.reached=i;break}}!this.finishReached&&Of(e,t,this.halfWidth,this.layout.finish)&&(this.finishReached=!0,n.finished=!0);for(let r of this.layout.hints)if(Of(e,t,this.halfWidth,r.trigger)){n.hint=r.text;break}return n}},jf=0,Mf=1,Nf=2,Pf=3,Ff=4,If=5,Lf=[jf,Mf,Ff,If],Rf=[jf,Mf,Nf,Pf,Ff,If],zf=.012,Bf=new Set([`plain`,`roof`,`building`]),Vf=.08,Hf=.1,Uf=.12,Wf=.02,Gf={white:Lc.white,panel:Lc.panel,concrete:Lc.concrete,gray:Lc.gray,dark:Lc.dark,metal:Lc.metal,red:Lc.red,glass:Lc.glass},Kf=class{positions=[];normals=[];uvs=[];indices=[];vertexCount=0;toGeometry(){let e=new dr;return e.setAttribute(`position`,new $n(this.positions,3)),e.setAttribute(`normal`,new $n(this.normals,3)),e.setAttribute(`uv`,new $n(this.uvs,2)),e.setIndex(this.vertexCount>65535?new Qn(this.indices,1):new Zn(this.indices,1)),e.computeBoundingBox(),e.computeBoundingSphere(),e}};function qf(e,t,n){let r=t[0]-e[0],i=t[1]-e[1],a=t[2]-e[2];switch(n){case jf:return{origin:[t[0],e[1],t[2]],uDir:[0,0,-1],vDir:[0,1,0],uLength:a,vLength:i,u0:-t[2],v0:e[1]};case Mf:return{origin:[e[0],e[1],e[2]],uDir:[0,0,1],vDir:[0,1,0],uLength:a,vLength:i,u0:e[2],v0:e[1]};case Nf:return{origin:[e[0],t[1],t[2]],uDir:[1,0,0],vDir:[0,0,-1],uLength:r,vLength:a,u0:e[0],v0:-t[2]};case Pf:return{origin:[e[0],e[1],e[2]],uDir:[1,0,0],vDir:[0,0,1],uLength:r,vLength:a,u0:e[0],v0:e[2]};case Ff:return{origin:[e[0],e[1],t[2]],uDir:[1,0,0],vDir:[0,1,0],uLength:r,vLength:i,u0:e[0],v0:e[1]};default:return{origin:[t[0],e[1],e[2]],uDir:[-1,0,0],vDir:[0,1,0],uLength:r,vLength:i,u0:-t[0],v0:e[1]}}}var Jf=class{batches=new Map;transform=null;point=new G;direction=new G;batch(e){let t=this.batches.get(e);return t||(t=new Kf,this.batches.set(e,t)),t}vertex(e,t,n,r,i,a,o,s,c){if(this.transform){let s=this.point.set(t,n,r).applyMatrix4(this.transform),c=this.direction.set(i,a,o).transformDirection(this.transform);e.positions.push(s.x,s.y,s.z),e.normals.push(c.x,c.y,c.z)}else e.positions.push(t,n,r),e.normals.push(i,a,o);return e.uvs.push(s,c),e.vertexCount++}rect(e,t,n,r,i,a,o=0,s=0,c=1,l=1){if(r<=1e-5||a<=1e-5)return;let u=this.batch(e),d=n[1]*i[2]-n[2]*i[1],f=n[2]*i[0]-n[0]*i[2],p=n[0]*i[1]-n[1]*i[0],m=n[0]*r,h=n[1]*r,g=n[2]*r,_=i[0]*a,v=i[1]*a,y=i[2]*a,b=o+r*c,x=s+a*l,S=this.vertex(u,t[0],t[1],t[2],d,f,p,o,s),C=this.vertex(u,t[0]+m,t[1]+h,t[2]+g,d,f,p,b,s),w=this.vertex(u,t[0]+m+_,t[1]+h+v,t[2]+g+y,d,f,p,b,x),T=this.vertex(u,t[0]+_,t[1]+v,t[2]+y,d,f,p,o,x);u.indices.push(S,C,w,S,w,T)}boxFace(e,t,n,r){let i=qf(t,n,r);this.rect(e,i.origin,i.uDir,i.uLength,i.vDir,i.vLength,i.u0,i.v0)}box(e,t,n,r=Rf){for(let i of r)this.boxFace(e,t,n,i)}framedBoxFace(e,t,n,r,i,a,o,s,c,l=!1){let u=qf(n,r,i),d=u.uLength-a-o,f=u.vLength-s-c;if(d<=.02||f<=.02){this.rect(e,u.origin,u.uDir,u.uLength,u.vDir,u.vLength,u.u0,u.v0);return}let p=(e,t)=>[u.origin[0]+u.uDir[0]*e+u.vDir[0]*t,u.origin[1]+u.uDir[1]*e+u.vDir[1]*t,u.origin[2]+u.uDir[2]*e+u.vDir[2]*t];this.rect(e,p(0,0),u.uDir,u.uLength,u.vDir,s,u.u0,u.v0),this.rect(e,p(0,u.vLength-c),u.uDir,u.uLength,u.vDir,c,u.u0,u.v0+u.vLength-c),this.rect(e,p(0,s),u.uDir,a,u.vDir,f,u.u0,u.v0+s),this.rect(e,p(u.uLength-o,s),u.uDir,o,u.vDir,f,u.u0+u.uLength-o,u.v0+s),l?this.rect(t,p(a,s),u.uDir,d,u.vDir,f,u.u0+a,u.v0+s):this.rect(t,p(a,s),u.uDir,d,u.vDir,f,0,0)}orientedBox(e,t,n,r,i,a,o,s){let c=(e,c,l)=>[t[0]+n[0]*a*e+r[0]*o*c+i[0]*s*l,t[1]+n[1]*a*e+r[1]*o*c+i[1]*s*l,t[2]+n[2]*a*e+r[2]*o*c+i[2]*s*l],l=e=>[-e[0],-e[1],-e[2]],u=a*2,d=o*2,f=s*2;this.rect(e,c(1,-1,1),l(i),f,r,d),this.rect(e,c(-1,-1,-1),i,f,r,d),this.rect(e,c(-1,1,1),n,u,l(i),f),this.rect(e,c(-1,-1,-1),n,u,i,f),this.rect(e,c(-1,-1,1),n,u,r,d),this.rect(e,c(1,-1,-1),l(n),u,r,d)}beam(e,t,n,r,i=r){let a=n[0]-t[0],o=n[1]-t[1],s=n[2]-t[2],c=Math.hypot(a,o,s);if(c<1e-5)return;let l=[a/c,o/c,s/c],u=Math.abs(l[1])>.92?[1,0,0]:[0,1,0],d=u[1]*l[2]-u[2]*l[1],f=u[2]*l[0]-u[0]*l[2],p=u[0]*l[1]-u[1]*l[0],m=Math.hypot(d,f,p);d/=m,f/=m,p/=m;let h=[d,f,p],g=[h[1]*l[2]-h[2]*l[1],h[2]*l[0]-h[0]*l[2],h[0]*l[1]-h[1]*l[0]],_=[(t[0]+n[0])/2,(t[1]+n[1])/2,(t[2]+n[2])/2];this.orientedBox(e,_,h,l,g,r/2,c/2,i/2)}cylinder(e,t,n,r,i,a=!0,o=!0){let s=this.batch(e),c=n[0]-t[0],l=n[1]-t[1],u=n[2]-t[2],d=Math.hypot(c,l,u);if(d<1e-5||r<=0)return;let f=[c/d,l/d,u/d],p=Math.abs(f[1])>.92?[1,0,0]:[0,1,0],m=p[1]*f[2]-p[2]*f[1],h=p[2]*f[0]-p[0]*f[2],g=p[0]*f[1]-p[1]*f[0],_=Math.hypot(m,h,g);m/=_,h/=_,g/=_;let v=f[1]*g-f[2]*h,y=f[2]*m-f[0]*g,b=f[0]*h-f[1]*m,x=[],S=[],C=Math.PI*2*r;for(let e=0;e<=i;e++){let a=e/i*Math.PI*2,o=Math.cos(a),c=Math.sin(a),l=m*o+v*c,u=h*o+y*c,f=g*o+b*c,p=e/i*C;x.push(this.vertex(s,t[0]+l*r,t[1]+u*r,t[2]+f*r,l,u,f,p,0)),S.push(this.vertex(s,n[0]+l*r,n[1]+u*r,n[2]+f*r,l,u,f,p,d))}for(let e=0;e<i;e++)s.indices.push(x[e],x[e+1],S[e+1],x[e],S[e+1],S[e]);let w=(e,t)=>{let n=f[0]*t,a=f[1]*t,o=f[2]*t,c=this.vertex(s,e[0],e[1],e[2],n,a,o,0,0),l=[];for(let t=0;t<=i;t++){let c=t/i*Math.PI*2,u=Math.cos(c)*r,d=Math.sin(c)*r;l.push(this.vertex(s,e[0]+m*u+v*d,e[1]+h*u+y*d,e[2]+g*u+b*d,n,a,o,u,d))}for(let e=0;e<i;e++)t>0?s.indices.push(c,l[e],l[e+1]):s.indices.push(c,l[e+1],l[e])};a&&w(t,-1),o&&w(n,1)}flatRing(e,t,n,r,i){let a=this.batch(e),o=[],s=[];for(let e=0;e<=i;e++){let c=e/i*Math.PI*2,l=Math.cos(c),u=Math.sin(c);o.push(this.vertex(a,t[0]+l*n,t[1],t[2]+u*n,0,1,0,l*n,u*n)),s.push(this.vertex(a,t[0]+l*r,t[1],t[2]+u*r,0,1,0,l*r,u*r))}for(let e=0;e<i;e++)a.indices.push(o[e],o[e+1],s[e+1],o[e],s[e+1],s[e])}shroud(e,t,n,r,i,a){let o=this.batch(e),[s,c,l]=t,u=c+i;for(let e=0;e<a;e++){let t=e/a*Math.PI*2,i=(e+1)/a*Math.PI*2,d=Math.cos(t),f=Math.sin(t),p=Math.cos(i),m=Math.sin(i),h=this.vertex(o,s+d*r,c,l+f*r,d,0,f,0,0),g=this.vertex(o,s+p*r,c,l+m*r,p,0,m,0,0),_=this.vertex(o,s+p*r,u,l+m*r,p,0,m,0,0),v=this.vertex(o,s+d*r,u,l+f*r,d,0,f,0,0);o.indices.push(h,_,g,h,v,_);let y=this.vertex(o,s+d*n,c,l+f*n,-d,0,-f,0,0),b=this.vertex(o,s+p*n,c,l+m*n,-p,0,-m,0,0),x=this.vertex(o,s+p*n,u,l+m*n,-p,0,-m,0,0),S=this.vertex(o,s+d*n,u,l+f*n,-d,0,-f,0,0);o.indices.push(y,b,x,y,x,S);let C=this.vertex(o,s+d*n,u,l+f*n,0,1,0,0,0),w=this.vertex(o,s+p*n,u,l+m*n,0,1,0,0,0),T=this.vertex(o,s+p*r,u,l+m*r,0,1,0,0,0),E=this.vertex(o,s+d*r,u,l+f*r,0,1,0,0,0);o.indices.push(C,w,T,C,T,E)}}flatPolygon(e,t,n){if(n.length<3)return;let r=this.batch(e),i=0;for(let e=0;e<n.length;e++){let t=n[e],r=n[(e+1)%n.length];i+=t[0]*r[1]-r[0]*t[1]}let a=n.map(e=>this.vertex(r,e[0],t,e[1],0,1,0,e[0],e[1]));for(let e=1;e<n.length-1;e++)i>0?r.indices.push(a[0],a[e+1],a[e]):r.indices.push(a[0],a[e],a[e+1])}},Yf=`
attribute vec2 glow;      // x: 0 = soft column, 1 = floor glow disc, 2 = light curtain; y: 0..1 falloff coordinate
varying vec2 vGlow;
varying vec3 vTint;
varying vec3 vViewNormal;
varying vec3 vViewPosition;

void main() {
  vGlow = glow;
  vec4 local = vec4( position, 1.0 );
  vec3 localNormal = normal;
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
    localNormal = mat3( instanceMatrix ) * localNormal;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint = instanceColor;
  #else
    vTint = vec3( 1.0 );
  #endif
  vec4 viewPosition = modelViewMatrix * local;
  vViewNormal = normalize( normalMatrix * localNormal );
  vViewPosition = viewPosition.xyz;
  gl_Position = projectionMatrix * viewPosition;
}
`,Xf=`
uniform vec3 uColor;
uniform float uIntensity;
uniform float uTime;
varying vec2 vGlow;
varying vec3 vTint;
varying vec3 vViewNormal;
varying vec3 vViewPosition;

#include <common>

void main() {
  float alpha;
  // Clamped: with multisampling a varying can overshoot at triangle edges, and pow() of a negative is undefined.
  float falloff = clamp( 1.0 - vGlow.y, 0.0, 1.0 );
  if ( vGlow.x < 0.5 ) {
    // Column of light: brightest at the base, fading upwards, soft at the silhouette.
    float facing = abs( dot( normalize( vViewNormal ), normalize( vViewPosition ) ) );
    alpha = pow( falloff, 1.6 ) * facing * facing * 0.6;
  } else if ( vGlow.x < 1.5 ) {
    // Pool of light on the floor.
    alpha = pow( falloff, 2.2 ) * 0.55;
  } else {
    // Light curtain: a thin sheet that fades out quickly above the floor, with slow bands of
    // light drifting up. Kept faint: red blended over white roofs and sky turns pink.
    float rise = pow( falloff, 3.0 );
    float bands = 0.7 + 0.3 * sin( vGlow.y * 26.0 - uTime * 3.2 );
    alpha = rise * bands * 0.42;
  }
  gl_FragColor = vec4( uColor * vTint * uIntensity, alpha );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function Zf(e){return e===`white`||e===`panel`?`concrete`:e===`concrete`?`gray`:e}function Qf(e){return e===`glass`?`metal`:e}function $f(e){return[e[0],e[1],e[2]]}function ep(e){let t=1/0,n=-1/0;for(let r of e.boxes)r.style===`roof`&&(t=Math.min(t,r.max[1]),n=Math.max(n,r.max[1]));if(t===1/0){let t=e.checkpoints[0]?.spawn.position[1]??e.streetY+60;return{low:t,high:t}}return{low:t,high:n}}function tp(e,t){let n=1e-4,r=[!1,!1,!1,!1,!1,!1];for(let i of Rf){let a=i>>1,o=!(i&1),s=o?e.max[a]:e.min[a],c=(a+1)%3,l=(a+2)%3,u=[];for(let r of t){if(r===e||(o?r.min[a]>s+n||r.max[a]<=s+n:r.max[a]<s-n||r.min[a]>=s-n))continue;let t=Math.max(r.min[c],e.min[c]),i=Math.min(r.max[c],e.max[c]),d=Math.max(r.min[l],e.min[l]),f=Math.min(r.max[l],e.max[l]);i-t>n&&f-d>n&&u.push([t,i,d,f])}if(u.length===0)continue;let d=(e,t,n)=>{let r=[e,t];for(let e of u)r.push(e[n],e[n+1]);return r.sort((e,t)=>e-t)},f=d(e.min[c],e.max[c],0),p=d(e.min[l],e.max[l],2),m=!1;for(let e=0;e+1<f.length&&!m;e++){if(f[e+1]-f[e]<=n)continue;let t=(f[e]+f[e+1])/2;for(let e=0;e+1<p.length&&!m;e++){if(p[e+1]-p[e]<=n)continue;let r=(p[e]+p[e+1])/2;m=!u.some(e=>t>e[0]&&t<e[1]&&r>e[2]&&r<e[3])}}r[i]=!m}return r}var np=[!1,!1,!1,!1,!1,!1];function rp(e,t,n){let r=Math.max(n.min[0]-e,0,e-n.max[0]),i=Math.max(n.min[2]-t,0,t-n.max[2]);return Math.hypot(r,i)}function ip(e,t,n,r,i){let a=-1/0;for(let i of e){if(i.collide===!1||t<i.min[0]||t>i.max[0]||n<i.min[2]||n>i.max[2])continue;let e=i.max[1];e<=r&&e>a&&(a=e)}return a===-1/0?i:a}var ap=class e{group=new cn;materials;geometries=[];ownedMaterials=[];fans=[];fanMesh=null;beacons=[];beaconCores=null;beaconGlows=null;pads=[];padMesh=null;padPulseMesh=null;padPulseMaterial=null;padPulseTime=-1;finishMaterial=null;solids=[];boxesByName=new Map;activeCheckpoint=0;matrix=new Nt;quaternion=new ut;position=new G;scale=new G;color=new q;static UP=new G(0,1,0);static PENDING_COLOR=new q(Lc.red);static REACHED_COLOR=new q(0xbfe0ff);constructor(e,t){this.materials=t,this.group.name=`level:${e.name}`,this.solids=e.boxes.filter(e=>Bf.has(e.style));for(let t of e.boxes)t.name&&this.boxesByName.set(t.name,t);let n=new Jf;for(let t of e.boxes)this.addBox(n,t,e.streetY);this.addWallRunBands(n,e);for(let t of e.decor)this.addDecor(n,t,e);this.addFinishOutline(n,e),this.createStaticMeshes(n),this.createFans(),this.createBeacons(),this.createCheckpointPads(e),this.createFinishCurtain(e),this.configureHaze(e),this.setActiveCheckpoint(0),this.solids=[],this.boxesByName.clear()}setActiveCheckpoint(t){let n=t>this.activeCheckpoint;this.activeCheckpoint=t,this.padMesh&&(this.pads.forEach((n,r)=>{let i=n.index<=t;this.color.copy(i?e.REACHED_COLOR:e.PENDING_COLOR).multiplyScalar(i?.9:1.25),this.padMesh.setColorAt(r,this.color)}),this.padMesh.instanceColor&&(this.padMesh.instanceColor.needsUpdate=!0));let r=this.pads.find(e=>e.index===t);n&&r&&this.padPulseMesh&&(this.padPulseMesh.position.set(r.x,r.y+zf*2,r.z),this.padPulseMesh.visible=!0,this.padPulseTime=0)}update(t,n,r){if(this.fanMesh){let e=!1;for(let t=0;t<this.fans.length;t++){let i=this.fans[t],a=i.x-r.x,o=i.z-r.z;a*a+o*o>14400||(this.writeFanMatrix(t,i,n),e=!0)}e&&(this.fanMesh.instanceMatrix.needsUpdate=!0)}if(this.beaconCores&&this.beaconGlows){for(let t=0;t<this.beacons.length;t++){let r=this.beacons[t];if(r.checkpoint>=0&&r.checkpoint<=this.activeCheckpoint)this.color.copy(e.REACHED_COLOR).multiplyScalar(.55),this.beaconGlows.setColorAt(t,this.color),this.color.copy(e.REACHED_COLOR).multiplyScalar(.9),this.beaconCores.setColorAt(t,this.color);else{let e=.5+.5*Math.sin(n*2.6+r.phase);this.color.copy(r.color).multiplyScalar(.85+.4*e),this.beaconGlows.setColorAt(t,this.color),this.color.copy(r.color).multiplyScalar(1.5+.7*e),this.beaconCores.setColorAt(t,this.color)}}this.beaconCores.instanceColor&&(this.beaconCores.instanceColor.needsUpdate=!0),this.beaconGlows.instanceColor&&(this.beaconGlows.instanceColor.needsUpdate=!0)}if(this.padPulseMesh&&this.padPulseMaterial&&this.padPulseTime>=0){this.padPulseTime+=t;let e=this.padPulseTime/.9;if(e>=1)this.padPulseTime=-1,this.padPulseMesh.visible=!1;else{let t=1-(1-e)*(1-e);this.padPulseMesh.scale.setScalar(.9+t*3.2),this.padPulseMaterial.opacity=(1-e)*.9}}this.finishMaterial&&(this.finishMaterial.uniforms.uTime.value=n,this.finishMaterial.uniforms.uIntensity.value=1+.25*Math.sin(n*3.1))}dispose(){this.group.removeFromParent();for(let e of this.geometries)e.dispose();for(let e of this.ownedMaterials)e.dispose();for(let e of[this.fanMesh,this.beaconCores,this.beaconGlows,this.padMesh])e?.dispose();this.group.clear(),this.geometries.length=0,this.ownedMaterials.length=0,this.fanMesh=null,this.beaconCores=null,this.beaconGlows=null,this.padMesh=null,this.padPulseMesh=null,this.padPulseMaterial=null,this.finishMaterial=null}addBox(e,t,n){let r=t.max[0]-t.min[0],i=t.max[1]-t.min[1],a=t.max[2]-t.min[2];if(!(r<=0||i<=0||a<=0))switch(t.style){case`roof`:this.addRoof(e,t,tp(t,this.solids));break;case`building`:this.addBuilding(e,t,n,tp(t,this.solids));break;case`railing`:this.addRailing(e,t);break;case`vent`:{let n=tp(t,this.solids);this.addVent(e,t,n),this.addShadowFloor(e,t,n);break}case`acUnit`:{let n=tp(t,this.solids);this.addAcUnit(e,t,n),this.addShadowFloor(e,t,n);break}case`glassPanel`:this.addGlassPanel(e,t);break;default:{if(this.addDoor(e,t))break;let n=tp(t,this.solids);e.box(`mat:${t.mat}`,t.min,t.max,Rf.filter(e=>!n[e])),this.addShadowFloor(e,t,n);break}}}addShadowFloor(e,t,n){if(!n[Pf])return;let{min:r,max:i}=t,a=i[1]-r[1],o=Hf;if(a<.2||Math.min(i[0]-r[0],i[2]-r[2])<.25)return;let s=r[1]+Math.min(Vf,a*.4),c=Ic[0]<0?r[0]+o:r[0],l=Ic[0]>0?i[0]-o:i[0],u=Ic[2]<0?r[2]+o:r[2],d=Ic[2]>0?i[2]-o:i[2];e.boxFace(`mat:white`,[c,s,u],[l,i[1],d],Pf)}addRoof(e,t,n=np){let{min:r,max:i}=t,a=`mat:${t.mat}`,o=Zf(t.mat),s=`mat:${o}`,c=i[0]-r[0],l=i[1]-r[1],u=i[2]-r[2],d=Math.min(c,u),f=o===t.mat?0:d>=3?.24:d>=1.2?.1:0;f>0?e.framedBoxFace(s,a,r,i,Nf,f,f,f,f,!0):e.boxFace(a,r,i,Nf);let p=Math.min(l,.3),m=t.mat===`white`?`mat:panel`:a,h=i[1]-p,g=Lf.filter(e=>!n[e]);e.box(s,[r[0],h,r[2]],i,g),l>p+.001&&e.box(m,r,[i[0],h,i[2]],g),n[Pf]||e.boxFace(m,r,i,Pf)}addBuilding(e,t,n,r=np){let{min:i,max:a}=t,o=`facade:${t.facade??`office`}`,s=md(a[1]-i[1]);for(let t of Lf){if(r[t])continue;let n=qf(i,a,t),c=pd(n.uLength);e.rect(o,n.origin,n.uDir,n.uLength,n.vDir,n.vLength,0,-s,c/n.uLength,s/n.vLength)}r[Nf]||e.boxFace(`mat:${t.mat===`glass`?`concrete`:t.mat}`,i,a,Nf),i[1]>n+.5&&!r[Pf]&&e.boxFace(`mat:concrete`,i,a,Pf)}addWallRunBands(e,t){let n=.001,r=t.boxes.filter(e=>e.style===`building`),i=new Set;for(let a of t.boxes){if(a.style!==`plain`||a.mat!==`red`||a.collide!==!1)continue;let o=a.max[0]-a.min[0]<=a.max[2]-a.min[2]?0:2,s=o===0?2:0,c=a.max[s]-a.min[s];if(!(a.max[o]-a.min[o]>.1||c<(a.max[1]-a.min[1])*3))for(let c of[!0,!1]){let l=c?a.min[o]:a.max[o],u=e=>c?e.max[o]:e.min[o],d=r.find(e=>Math.abs(u(e)-l)<n&&e.min[s]<a.max[s]-n&&e.max[s]>a.min[s]+n&&e.min[1]<=a.min[1]&&e.max[1]>=a.max[1]);if(!d)continue;let f=d.min[s],p=d.max[s];for(let e=!0;e;){e=!1;for(let t of r)Math.abs(u(t)-l)>n||Math.abs(t.max[1]-d.max[1])>n||t.min[1]>a.min[1]||t.max[s]<f-n||t.min[s]>p+n||(t.min[s]<f-n||t.max[s]>p+n)&&(f=Math.min(f,t.min[s]),p=Math.max(p,t.max[s]),e=!0)}let m=`${o}:${c}:${l.toFixed(3)}:${f.toFixed(3)}:${p.toFixed(3)}`;if(i.has(m))continue;i.add(m);let h=a.min[1],g=a.max[1];for(let e of t.boxes)e.style!==`roof`||Math.abs((c?e.min[o]:e.max[o])-l)>n||e.max[s]<f+n||e.min[s]>p-n||e.max[1]>a.min[1]-3&&e.max[1]<g&&(h=Math.min(h,e.max[1]));let _=d.max[1],v=_-d.min[1],y=v/md(v),b=Math.min(_,_-Math.floor((_-g-.3)/y)*y),x=[0,Math.max(d.min[1],_-Math.ceil((_-h+.05)/y)*y),0],S=[0,b,0];x[s]=f,S[s]=p,x[o]=c?l:l-Wf,S[o]=c?l+Wf:l;let C=c?o*2+1:o*2;e.box(`mat:panel`,$f(x),$f(S),Rf.filter(e=>e!==C))}}}addDoor(e,t){let n=t.name;if(!n||t.collide!==!1)return!1;if(n.endsWith(`:door`))return this.boxesByName.has(`${n}-frame`);if(!n.endsWith(`:door-frame`))return!1;let r=this.boxesByName.get(n.slice(0,-6));if(!r||r.collide!==!1)return!1;let i=t.max[0]-t.min[0]<=t.max[2]-t.min[2]?0:2,a=i===0?2:0,o=r.min[i]+r.max[i]>=t.min[i]+t.max[i]?1:-1,s=o>0?t.min[i]:t.max[i],c=o>0?t.max[i]:t.min[i],l=o>0?r.max[i]:r.min[i],u=(t,n,r,c,l,u,d)=>{if(l-c<1e-4||d-u<1e-4)return;let f=[0,u,0],p=[0,d,0];f[i]=Math.min(s+o*n,s+o*r),p[i]=Math.max(s+o*n,s+o*r),f[a]=c,p[a]=l;let m=o>0?i*2+1:i*2;e.box(t,$f(f),$f(p),Rf.filter(e=>e!==m||n>1e-4))},d=Math.abs(c-s),f=Math.abs(l-s),p=f+.015,m=`mat:${t.mat}`,h=`mat:${r.mat===`dark`?`gray`:r.mat}`,g=r.min[1],_=r.min[a],v=r.max[a];u(m,0,p,t.min[a],_,t.min[1],t.max[1]),u(m,0,p,v,t.max[a],t.min[1],t.max[1]),u(m,0,p,_,v,r.max[1],t.max[1]);let y=g+Math.min(.9,(r.max[1]-g)*.42),b=.03;u(h,0,f,_,v,g,y),u(h,0,f,_,v,y+b,r.max[1]),u(m,0,d,_,v,y,y+b);let x=Math.min(.11,(v-_)*.12);return u(`mat:metal`,f,f+.05,v-x-.04,v-x,y+b+.06,y+b+.24),!0}addRailing(e,t){let{min:n,max:r}=t,i=r[0]-n[0],a=r[1]-n[1],o=r[2]-n[2],s=`mat:${Qf(t.mat)}`,c=i>=o,l=c?i:o,u=c?o:i;if(a<.35||l<.3){e.box(s,n,r);return}let d=c?(n[2]+r[2])/2:(n[0]+r[0])/2,f=c?n[0]:n[2],p=(t,n,r,i,a,o,s=Rf)=>{let l=c?[f+t,i,d-r]:[d-r,i,f+t],u=c?[f+n,a,d+r]:[d+r,a,f+n];e.box(o,l,u,s)},m=u/2,h=Math.min(u,.07),g=Math.min(.06,a*.1),_=n[1]+Math.min(.07,a*.1),v=_+.04;p(0,l,m,r[1]-g,r[1],s),p(0,l,Math.min(m,.025),_,v,s);let y=Math.max(2,Math.ceil(l/1.9)+1);for(let e=0;e<y;e++){let t=h/2+(l-h)*e/(y-1);p(t-h/2,t+h/2,Math.min(m,h/2),n[1],r[1]-g,s)}let b=c?[Ff,If]:[jf,Mf];p(h,l-h,Math.min(m,.008),v,r[1]-g,`glassPane`,b)}addVent(e,t,n=np){let r=`mat:${t.mat===`glass`?`metal`:t.mat}`,i=[t.min[0],t.min[1],t.min[2]],a=[t.max[0],t.max[1],t.max[2]],o=[a[0]-i[0],a[1]-i[1],a[2]-i[2]],s=o[0]>=o[2]?0:2;o[1]>o[s]*1.05&&(s=1);let c=+(s===0),l=s===2?1:2,u=o[s],d=Math.min(o[c],o[l]),f=d>.3?Math.min(.055,Math.max(.03,d*.045)):0,p=Math.min(d>.9?.1:.07,u/4);if(f===0||u<.3){e.box(r,t.min,t.max,Rf.filter(e=>!(e===Pf&&n[e])));return}let m=[...i],h=[...a];m[c]+=f,h[c]-=f,m[l]+=f,h[l]-=f,m[s]+=p,h[s]-=p;let g=Rf.filter(e=>Math.floor(e/2)!==s);e.box(r,$f(m),$f(h),g);let _=Math.max(2,Math.round(u/1.1)+1),v=Math.min(o[c],o[l])>=.45,y=s*2,b=s*2+1;for(let t=0;t<_;t++){let o=(u-p)*t/(_-1),c=[...i],l=[...a];c[s]=i[s]+o,l[s]=i[s]+o+p;let d=t===0,f=t===_-1;for(let t of Rf)t===Pf&&n[Pf]||((d&&t===b||f&&t===y)&&v?e.framedBoxFace(r,`grille`,$f(c),$f(l),t,.07,.07,.07,.07):e.boxFace(r,$f(c),$f(l),t))}}addAcUnit(e,t,n=np){let{min:r,max:i}=t,a=`mat:${t.mat===`glass`?`metal`:t.mat}`,o=i[0]-r[0],s=i[1]-r[1],c=i[2]-r[2],l=s>.45&&Math.min(o,c)>.5?.05:0,u=[i[0],i[1]-l,i[2]];for(let t of Lf)(t===jf||t===Mf?c:o)>=.55&&s>=.45?e.framedBoxFace(a,`grille`,r,u,t,.07,.07,.09,.11):e.boxFace(a,r,u,t);if(e.boxFace(a,r,u,Nf),n[Pf]||e.boxFace(a,r,u,Pf),l===0)return;let d=o>=c,f=d?o:c,p=d?c:o,m=Math.max(1,Math.min(3,Math.round(f/p))),h=f/m,g=Math.min(p,h)*.4,_=u[1];for(let t=0;t<m;t++){let n=(t+.5)*h,o=d?r[0]+n:(r[0]+i[0])/2,s=d?(r[2]+i[2])/2:r[2]+n;e.shroud(a,[o,_,s],g,g+.035,l,20),e.flatRing(`decal:dark`,[o,_+.004,s],0,g,20);let c=.022;e.box(`mat:metal`,[o-g,i[1]-c,s-c/2],[o+g,i[1],s+c/2]),e.box(`mat:metal`,[o-c/2,i[1]-c,s-g],[o+c/2,i[1],s+g]),this.fans.push({x:o,y:_+l*.45,z:s,radius:g*.93,speed:10+t%2*1.5,phase:this.fans.length*1.7})}}addGlassPanel(e,t){let n=[t.min[0],t.min[1],t.min[2]],r=[t.max[0],t.max[1],t.max[2]],i=[r[0]-n[0],r[1]-n[1],r[2]-n[2]],a=0;i[1]<i[a]&&(a=1),i[2]<i[a]&&(a=2);let o=+(a===0),s=a===2?1:2;if(i[a]>.6){e.box(`glassPane`,t.min,t.max);return}let c=a===1,l=`${c?`trim`:`mat`}:${Qf(t.mat)}`,u=Math.min(c?.07:.05,i[o]*.2,i[s]*.2),d=(t,i,a,u)=>{let d=[...n],f=[...r];d[o]=t,f[o]=i,d[s]=a,f[s]=u,e.box(l,$f(d),$f(f),c?Rf.filter(e=>e!==Pf):Rf)};d(n[o],r[o],n[s],n[s]+u),d(n[o],r[o],r[s]-u,r[s]),d(n[o],n[o]+u,n[s]+u,r[s]-u),d(r[o]-u,r[o],n[s]+u,r[s]-u);let f=[...n],p=[...r];f[o]+=u,p[o]-=u,f[s]+=u,p[s]-=u;let m=c?n[a]+i[a]*.72:(n[a]+r[a])/2,h=Math.min(i[a]/2,.012);if(c){let t=n[1]+Math.min(.03,i[1]*.2);e.boxFace(`mat:dark`,[f[0],n[1],f[2]],[p[0],t,p[2]],Nf)}f[a]=m-h,p[a]=m+h,e.box(`glassPane`,$f(f),$f(p),c?[Nf]:[a*2,a*2+1])}addDecor(e,t,n){switch(t.type){case`pipe`:this.addPipe(e,t.from,t.to,t.radius,t.mat);break;case`floorMark`:this.addFloorMark(e,t);break;case`antenna`:this.addAntenna(e,t.base,t.height);break;case`fan`:this.addRoofFan(e,t.center,t.radius);break;case`beacon`:this.addBeacon(t.base,t.height,t.mat,n);break;case`crane`:this.addCrane(e,t.base,t.height,t.jibLength,t.yaw)}}addPipe(e,t,n,r,i){let a=Math.max(r,Uf),o=`mat:${i===`glass`?`metal`:i}`,s=Math.hypot(n[0]-t[0],n[1]-t[1],n[2]-t[2]);if(s<1e-4)return;e.cylinder(o,t,n,a,12);let c=Math.min(.07,s*.2),l=a*1.4+.01,u=Math.max(1,Math.round(s/3)),d=e=>[t[0]+(n[0]-t[0])*e,t[1]+(n[1]-t[1])*e,t[2]+(n[2]-t[2])*e];for(let t=0;t<=u;t++){let n=t/u*(s-c)+c/2;e.cylinder(o,d((n-c/2)/s),d((n+c/2)/s),l,12)}}addFloorMark(e,t){let n=`decal:${t.mat}`,[r,i,a]=t.center,o=i+zf,s=-Math.sin(t.yaw),c=-Math.cos(t.yaw),l=Math.cos(t.yaw),u=-Math.sin(t.yaw),d=(e,t)=>[r+l*e+s*t,a+u*e+c*t],f=t=>{e.flatPolygon(n,o,t.map(([e,t])=>d(e,t)))},p=t.width/2,m=t.length/2;switch(t.shape){case`rect`:f([[-p,-m],[p,-m],[p,m],[-p,m]]);break;case`arrow`:{let e=Math.min(t.length*.48,t.width*.9),n=t.width*.36,r=m-e;f([[-n/2,-m],[n/2,-m],[n/2,r],[-n/2,r]]),f([[-p,r],[p,r],[0,m]]);break}case`chevrons`:{let e=Math.max(1,Math.min(6,Math.round(t.length/Math.max(t.width*.55,.4)))),n=t.length/e,r=n*.5,i=n*.36;for(let t=0;t<e;t++){let e=-m+t*n;f([[-p,e],[0,e+r],[0,e+r+i],[-p,e+i]]),f([[p,e],[0,e+r],[0,e+r+i],[p,e+i]])}break}case`stripe`:{let e=t.length>=t.width,n=e?t.length:t.width,r=e?t.width:t.length,i=Math.max(r*1.6,.3),a=Math.max(1,Math.round(n/i)),o=n/a,s=o*.52,c=Math.min(r,o-s);for(let t=0;t<a;t++){let i=-n/2+t*o;f([[i,-r/2],[i+s,-r/2],[i+s+c,r/2],[i+c,r/2]].map(([t,n])=>e?[n,t]:[t,n]))}break}}}addAntenna(e,t,n){let[r,i,a]=t;e.box(`mat:gray`,[r-.2,i,a-.2],[r+.2,i+.05,a+.2]);let o=n*.38;e.cylinder(`mat:metal`,[r,i+.05,a],[r,i+o,a],.05,8,!1,!0),e.cylinder(`mat:metal`,[r,i+o,a],[r,i+n-.1,a],.025,6,!1,!0);let s=[[.56,Math.min(1,n*.18),!0],[.72,Math.min(.75,n*.14),!1],[.86,Math.min(.5,n*.1),!0]];for(let[t,o,c]of s){let s=i+n*t;c?e.beam(`mat:dark`,[r-o,s,a],[r+o,s,a],.03):e.beam(`mat:dark`,[r,s,a-o],[r,s,a+o],.03)}e.box(`mat:red`,[r-.045,i+n-.1,a-.045],[r+.045,i+n,a+.045])}addRoofFan(e,t,n){let[r,i,a]=t,o=Math.max(.12,Math.min(.4,n*.45)),s=Math.max(.03,n*.07);e.shroud(`mat:metal`,[r,i,a],n-s,n,o,24),e.flatRing(`decal:dark`,[r,i+.006,a],0,n-s,24);let c=Math.max(.02,n*.035),l=i+o;e.box(`mat:metal`,[r-n+s,l-c,a-c/2],[r+n-s,l,a+c/2]),e.box(`mat:metal`,[r-c/2,l-c,a-n+s],[r+c/2,l,a+n-s]),this.fans.push({x:r,y:i+o*.5,z:a,radius:(n-s)*.95,speed:7.5,phase:this.fans.length*1.7})}addBeacon(e,t,n,r){let[i,a,o]=e,s=-1,c=7;for(let e of r.checkpoints){if(e.index===0)continue;let t=rp(i,o,e.trigger);t<c&&(c=t,s=e.index)}rp(i,o,r.finish)<=c&&(s=-1),this.beacons.push({x:i,y:a,z:o,height:t,color:new q(Gf[n]),checkpoint:s,phase:this.beacons.length*1.3})}addCrane(e,t,n,r,i){let a=`mat:red`;e.transform=new Nt().makeRotationY(i).setPosition(t[0],t[1],t[2]);let o=Math.max(1.2,Math.min(2.4,n*.04)),s=o/2,c=o*.1,l=c*.6;for(let t of[-1,1])for(let r of[-1,1])e.beam(a,[t*s,0,r*s],[t*s,n,r*s],c);let u=Math.max(2,Math.round(n/(o*1.5))),d=n/u,f=[[-s,0,-s],[s,0,-s],[s,0,s],[-s,0,s]];for(let t=0;t<=u;t++){let n=t*d;for(let r=0;r<4;r++){let i=f[r],o=f[(r+1)%4];if(e.beam(a,[i[0],n,i[2]],[o[0],n,o[2]],l),t<u){let s=(t+r)%2==0,c=s?i:o,u=s?o:i;e.beam(a,[c[0],n,c[2]],[u[0],n+d,u[2]],l)}}}let p=n+.9;e.box(`mat:gray`,[-s*1.25,n,-s*1.25],[s*1.25,p,s*1.25]),e.box(`mat:white`,[s*1.25,n-.5,-1.5],[s*1.25+1.3,n+1.3,.3]),e.box(`mat:dark`,[s*1.25+.1,n+.2,-1.56],[s*1.25+1.2,n+1.15,-1.5]);let m=[0,p+Math.max(3,Math.min(9,r*.17)),0];for(let t of[-1,1])for(let n of[-1,1])e.beam(a,[t*s*.8,p,n*s*.8],m,c*.8);let h=o*.3,g=o*.62,_=-s,v=-r,y=p-.2;e.beam(a,[-h,y,_],[-h,y,v],c*.8),e.beam(a,[h,y,_],[h,y,v],c*.8),e.beam(a,[0,y+g,_],[0,y+g,v+g],c*.8),e.beam(a,[0,y+g,v+g],[0,y,v],c*.8);let b=Math.max(3,Math.round((r-s)/(g*1.9))),x=(_-v)/b;for(let t=0;t<b;t++){let n=_-t*x,r=n-x,i=(n+r)/2;if(e.beam(a,[-h,y,n],[h,y,n],l*.8),!(i<v+g))for(let t of[-1,1])e.beam(a,[t*h,y,n],[0,y+g,i],l*.8),e.beam(a,[0,y+g,i],[t*h,y,r],l*.8)}e.beam(a,[-h,y,v],[h,y,v],l*.8);let S=r*.32;e.beam(a,[-h,y,s],[-h,y,S],c*.8),e.beam(a,[h,y,s],[h,y,S],c*.8),e.box(`mat:gray`,[-h,y-.05,s],[h,y+.02,S]),e.box(`mat:concrete`,[-h*1.3,y-1.5,S*.68],[h*1.3,y+.5,S*.98]),e.beam(`mat:dark`,m,[0,y+g,-r*.34],.07),e.beam(`mat:dark`,m,[0,y+g,-r*.7],.07),e.beam(`mat:dark`,m,[0,y+.1,S*.94],.07);let C=-r*.57,w=Math.min(n*.32,16);e.box(`mat:dark`,[-h*1.1,y-.3,C-.6],[h*1.1,y-.05,C+.6]),e.beam(`mat:dark`,[0,y-.3,C],[0,y-.3-w,C],.05),e.box(a,[-.28,y-.3-w-.55,C-.2],[.28,y-.3-w,C+.2]),e.transform=null}createStaticMeshes(e){for(let[t,n]of e.batches){if(n.vertexCount===0)continue;let e=n.toGeometry();this.geometries.push(e);let r,i=!0,a=!0;t.startsWith(`mat:`)?r=this.materials.get(t.slice(4)):t.startsWith(`trim:`)?(r=this.materials.get(t.slice(5)),i=!1):t.startsWith(`facade:`)?r=this.materials.facade(t.slice(7)):t.startsWith(`decal:`)?(r=this.materials.decal(t.slice(6)),i=!1):t===`grille`?r=this.materials.grille:(r=this.materials.glassPane,i=!1,a=!1);let o=new Fr(e,r);o.name=t,o.castShadow=i,o.receiveShadow=a,o.matrixAutoUpdate=!1,this.group.add(o)}}createFans(){if(this.fans.length===0)return;let e=new Jf;e.flatRing(`rotor`,[0,0,0],0,.2,10);for(let t=0;t<5;t++){let n=t/5*Math.PI*2,r=n+.62,i=.16;e.flatPolygon(`rotor`,0,[[Math.cos(n)*i,Math.sin(n)*i],[+Math.cos(n+.12),+Math.sin(n+.12)],[+Math.cos(r),+Math.sin(r)],[Math.cos(r-.3)*i,Math.sin(r-.3)*i]])}let t=e.batches.get(`rotor`).toGeometry();this.geometries.push(t);let n=new qr(t,this.materials.get(`metal`),this.fans.length);n.name=`fan-rotors`,n.castShadow=!1,n.receiveShadow=!1,n.frustumCulled=!1,n.instanceMatrix.setUsage(Ve),this.fanMesh=n,this.fans.forEach((e,t)=>this.writeFanMatrix(t,e,0)),n.instanceMatrix.needsUpdate=!0,this.group.add(n)}writeFanMatrix(t,n,r){this.quaternion.setFromAxisAngle(e.UP,r*n.speed+n.phase),this.position.set(n.x,n.y,n.z),this.scale.set(n.radius,1,n.radius),this.matrix.compose(this.position,this.quaternion,this.scale),this.fanMesh.setMatrixAt(t,this.matrix)}createBeacons(){if(this.beacons.length===0)return;let e=new oi(1,1,1,8,1,!1);e.translate(0,.5,0);let t=new Cr({color:0xffffff});t.name=`beacon-core`;let n=new qr(e,t,this.beacons.length);n.name=`beacon-cores`,n.frustumCulled=!1;let r=[],i=[],a=[],o=[],s=[];for(let e=0;e<=20;e++){let t=e/20*Math.PI*2,n=Math.cos(t),s=Math.sin(t);r.push(n,0,s,n,1,s),i.push(n,0,s,n,0,s),a.push(e/20,0,e/20,1),o.push(0,0,0,1)}for(let e=0;e<20;e++){let t=e*2;s.push(t,t+1,t+3,t,t+3,t+2)}let c=3.2,l=r.length/3;r.push(0,0,0),i.push(0,1,0),a.push(0,0),o.push(1,0);for(let e=0;e<=20;e++){let t=e/20*Math.PI*2;r.push(Math.cos(t)*c,0,Math.sin(t)*c),i.push(0,1,0),a.push(0,0),o.push(1,1)}for(let e=0;e<20;e++)s.push(l,l+2+e,l+1+e);let u=new dr;u.setAttribute(`position`,new $n(r,3)),u.setAttribute(`normal`,new $n(i,3)),u.setAttribute(`uv`,new $n(a,2)),u.setAttribute(`glow`,new $n(o,2)),u.setIndex(s);let d=this.createGlowMaterial(1),f=new qr(u,d,this.beacons.length);f.name=`beacon-glows`,f.frustumCulled=!1,f.renderOrder=2,this.beacons.forEach((e,t)=>{this.quaternion.identity(),this.position.set(e.x,e.y,e.z),this.scale.set(.05,e.height,.05),n.setMatrixAt(t,this.matrix.compose(this.position,this.quaternion,this.scale)),n.setColorAt(t,e.color),this.position.set(e.x,e.y+zf,e.z),this.scale.set(.3,e.height,.3),f.setMatrixAt(t,this.matrix.compose(this.position,this.quaternion,this.scale)),f.setColorAt(t,e.color)}),n.instanceMatrix.needsUpdate=!0,f.instanceMatrix.needsUpdate=!0,n.instanceColor?.setUsage(Ve),f.instanceColor?.setUsage(Ve),this.geometries.push(e,u),this.ownedMaterials.push(t,d),this.beaconCores=n,this.beaconGlows=f,this.group.add(n,f)}createGlowMaterial(e,t=0xffffff){return new vi({name:`glow`,vertexShader:Yf,fragmentShader:Xf,uniforms:{uColor:{value:new q(t)},uIntensity:{value:e},uTime:{value:0}},transparent:!0,blending:1,depthWrite:!1,side:2,fog:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4})}createCheckpointPads(t){for(let e of t.checkpoints){if(e.index===0)continue;let[n,r,i]=e.spawn.position;this.pads.push({index:e.index,x:n,y:ip(t.boxes,n,i,r+.4,r),z:i})}if(this.pads.length===0)return;let n=new Jf;n.flatRing(`pad`,[0,0,0],.86,1,40),n.flatRing(`pad`,[0,0,0],.6,.64,40);let r=n.batches.get(`pad`).toGeometry(),i=new Cr({color:0xffffff,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-6});i.name=`checkpoint-pad`;let a=new qr(r,i,this.pads.length);a.name=`checkpoint-pads`,a.frustumCulled=!1,this.pads.forEach((t,n)=>{this.quaternion.identity(),this.position.set(t.x,t.y+zf,t.z),this.scale.set(.8,1,.8),a.setMatrixAt(n,this.matrix.compose(this.position,this.quaternion,this.scale)),a.setColorAt(n,e.PENDING_COLOR)}),a.instanceMatrix.needsUpdate=!0,this.padMesh=a;let o=new Jf;o.flatRing(`pulse`,[0,0,0],.9,1,40);let s=o.batches.get(`pulse`).toGeometry(),c=new Cr({color:e.REACHED_COLOR,transparent:!0,opacity:0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-8});c.name=`checkpoint-pulse`;let l=new Fr(s,c);l.name=`checkpoint-pulse`,l.visible=!1,this.padPulseMesh=l,this.padPulseMaterial=c,this.geometries.push(r,s),this.ownedMaterials.push(i,c),this.group.add(a,l)}finishFootprint(e){let{min:t,max:n}=e.finish,r=(t[0]+n[0])/2,i=(t[2]+n[2])/2;return{min:t,max:n,floor:ip(e.boxes,r,i,t[1]+1.2,t[1])}}addFinishOutline(e,t){let{min:n,max:r,floor:i}=this.finishFootprint(t),a=.14,o=i+zf,s=n[0],c=r[0],l=n[2],u=r[2];c-s<a*3||u-l<a*3?e.flatPolygon(`decal:red`,o,[[s,l],[c,l],[c,u],[s,u]]):(e.flatPolygon(`decal:red`,o,[[s,l],[c,l],[c,l+a],[s,l+a]]),e.flatPolygon(`decal:red`,o,[[s,u-a],[c,u-a],[c,u],[s,u]]),e.flatPolygon(`decal:red`,o,[[s,l+a],[s+a,l+a],[s+a,u-a],[s,u-a]]),e.flatPolygon(`decal:red`,o,[[c-a,l+a],[c,l+a],[c,u-a],[c-a,u-a]]))}createFinishCurtain(e){let{min:t,max:n,floor:r}=this.finishFootprint(e),i=Math.max(1.5,Math.min(3.2,n[1]-r)),a=[[t[0],t[2]],[n[0],t[2]],[n[0],n[2]],[t[0],n[2]]],o=[],s=[],c=[],l=[],u=[],d=0;for(let e=0;e<4;e++){let t=a[e],n=a[(e+1)%4],f=Math.hypot(n[0]-t[0],n[1]-t[1]);if(f<.001)continue;let p=(n[1]-t[1])/f,m=-(n[0]-t[0])/f,h=o.length/3;o.push(t[0],r,t[1],n[0],r,n[1],n[0],r+i,n[1],t[0],r+i,t[1]),s.push(p,0,m,p,0,m,p,0,m,p,0,m),c.push(d,0,d+f,0,d+f,1,d,1),l.push(2,0,2,0,2,1,2,1),u.push(h,h+1,h+2,h,h+2,h+3),d+=f}if(u.length===0)return;let f=new dr;f.setAttribute(`position`,new $n(o,3)),f.setAttribute(`normal`,new $n(s,3)),f.setAttribute(`uv`,new $n(c,2)),f.setAttribute(`glow`,new $n(l,2)),f.setIndex(u);let p=this.createGlowMaterial(1,Lc.red);p.name=`finish-curtain`,p.polygonOffset=!1;let m=new Fr(f,p);m.name=`finish-curtain`,m.renderOrder=2,this.finishMaterial=p,this.geometries.push(f),this.ownedMaterials.push(p),this.group.add(m)}configureHaze(e){let t=ep(e);this.materials.routeRoofRange=t,this.materials.setGroundHaze(e.streetY,Math.max(t.low-5,e.streetY+10))}},op=170,sp=120,cp=400,lp=10,up=e=>e.maxX-e.minX,dp=e=>e.maxZ-e.minZ;function fp(e,t){return e.minX<t.maxX&&e.maxX>t.minX&&e.minZ<t.maxZ&&e.maxZ>t.minZ}function pp(e,t){let n=Math.max(e.minX-t.maxX,0,t.minX-e.maxX),r=Math.max(e.minZ-t.maxZ,0,t.minZ-e.maxZ);return Math.hypot(n,r)}function mp(e,t){if(!fp(e,t))return[e];let n=[];e.minX<t.minX&&n.push({minX:e.minX,maxX:t.minX,minZ:e.minZ,maxZ:e.maxZ}),e.maxX>t.maxX&&n.push({minX:t.maxX,maxX:e.maxX,minZ:e.minZ,maxZ:e.maxZ});let r=Math.max(e.minX,t.minX),i=Math.min(e.maxX,t.maxX);return e.minZ<t.minZ&&n.push({minX:r,maxX:i,minZ:e.minZ,maxZ:t.minZ}),e.maxZ>t.maxZ&&n.push({minX:r,maxX:i,minZ:t.maxZ,maxZ:e.maxZ}),n}var hp=class e{group=new cn;buildingCount;random;streetY;keepOut;roofLow;roofHigh;radius;facadeNear={office:[],glass:[],concrete:[]};facadeFar={office:[],glass:[],concrete:[]};detailNear=[];detailFar=[];geometries=[];meshes=[];count=0;static forLayout(t,n,r){return new e(t.bounds,t.streetY,n,r,{roofRange:ep(t)})}constructor(e,t,n,r=7919,i={}){this.random=hd(r),this.streetY=t,this.group.name=`city`;let a=i.margin??8;this.keepOut={minX:e.min[0]-a,maxX:e.max[0]+a,minZ:e.min[2]-a,maxZ:e.max[2]+a},this.radius=i.radius??1120;let o=i.roofRange??n.routeRoofRange;o?(this.roofLow=o.low,this.roofHigh=Math.max(o.high,o.low)):(this.roofHigh=Math.max(t+30,e.max[1]-12),this.roofLow=Math.max(t+24,this.roofHigh-16)),n.hasGroundHaze||n.setGroundHaze(t,Math.max(this.roofLow-5,t+10)),this.generate(),this.buildingCount=this.count,this.createGround(n),this.createMeshes(n)}dispose(){this.group.removeFromParent();for(let e of this.meshes)e.dispose();for(let e of this.geometries)e.dispose();this.group.clear(),this.meshes.length=0,this.geometries.length=0}range(e,t){return e+(t-e)*this.random()}chance(e){return this.random()<e}generate(){let{pitch:e,streetWidth:t}=ld,n=t/2,r=t=>Math.floor((t-this.radius)/e),i=t=>Math.ceil((t+this.radius)/e),a=this.pickLandmarkCells(r(this.keepOut.minX),i(this.keepOut.maxX),r(this.keepOut.minZ),i(this.keepOut.maxZ));for(let t=r(this.keepOut.minZ);t<i(this.keepOut.maxZ);t++)for(let o=r(this.keepOut.minX);o<i(this.keepOut.maxX);o++){let r={minX:o*e+n,maxX:(o+1)*e-n,minZ:t*e+n,maxZ:(t+1)*e-n},i=pp(r,this.keepOut);if(!(i>this.radius)){if(a.has(`${o},${t}`))this.addLandmark(r,i);else for(let e of mp(r,this.keepOut))this.fillBlock(e)}}}pickLandmarkCells(e,t,n,r){let{pitch:i}=ld,a=new Set,o=(this.keepOut.minX+this.keepOut.maxX)/2,s=(this.keepOut.minZ+this.keepOut.maxZ)/2,c=(this.keepOut.maxX-this.keepOut.minX)/2,l=(this.keepOut.maxZ-this.keepOut.minZ)/2,u=this.random()*Math.PI*2;for(let d=0;d<7;d++){let f=u+(d+this.range(-.3,.3))/7*Math.PI*2,p=this.range(430,720),m=o+Math.cos(f)*(c+p),h=s+Math.sin(f)*(l+p),g=Math.floor(m/i),_=Math.floor(h/i);g<e||g>=t||_<n||_>=r||a.add(`${g},${_}`)}return a}fillBlock(e){if(up(e)<lp||dp(e)<lp)return;let t=pp(e,this.keepOut),n=t<sp?.62:t<cp?.5:.3,r=t<sp?.05:t<cp?.1:.34,i=(e,t)=>{let r=t-e;if(r<34||!this.chance(n))return[[e,t]];let i=this.range(4,7),a=e+r*this.range(.42,.58);return[[e,a-i/2],[a+i/2,t]]};for(let[t,n]of i(e.minX,e.maxX))for(let[a,o]of i(e.minZ,e.maxZ))this.chance(r)||this.addBuilding({minX:t,maxX:n,minZ:a,maxZ:o})}static snap(e,t,n=1){return Math.max(n,Math.round(e/t))*t}addBuilding(t){let n=pp(t,this.keepOut),r=e.snap(up(t)-this.range(0,3),Z.bayWidth,3),i=e.snap(dp(t)-this.range(0,3),Z.bayWidth,3);if(r>up(t)||i>dp(t))return;let a=this.chance(.5)?t.minX+r/2:t.maxX-r/2,o=this.chance(.5)?t.minZ+i/2:t.maxZ-i/2,s=this.roofHigh+(n-30)*1.05,c,l,u=!1;if(n<sp){let e=6+this.random()**1.4*28;c=this.roofLow-e,n>45&&this.chance(.16)&&(c=Math.min(s,this.roofHigh+this.range(4,36))),l=this.chance(.52)?`office`:this.chance(.6)?`concrete`:`glass`}else if(n<cp){let e=(n-sp)/280;this.chance(.16+e*.2)?(u=!0,c=Math.min(s*.5+this.roofHigh*.5,this.roofHigh+this.range(30,55+e*60)),l=this.chance(.75)?`glass`:`office`):(c=this.roofLow+this.range(-24,6+e*30),l=this.chance(.52)?`office`:this.chance(.5)?`glass`:`concrete`)}else{u=this.chance(.8);let e=this.random();c=u?Math.min(s*.42+this.roofHigh*.58,this.roofHigh+30+e*e*150):this.roofLow+this.range(-10,36),l=this.chance(.7)?`glass`:this.chance(.6)?`office`:`concrete`}let d=this.streetY+Z.floorHeight*4,f=e.snap(Math.max(c,d)-this.streetY,Z.floorHeight,4),p=this.tint(l),m=n<op;if(this.count++,u&&Math.min(r,i)>=18){this.addTower(a,o,r,i,f,l,p,m);return}let h=m?this.facadeNear:this.facadeFar;if(Math.max(r,i)>=24&&f>Z.floorHeight*8&&this.chance(.38)){let t=r>=i,n=t?r:i,s=e.snap(n*this.range(.28,.42),Z.bayWidth,2),c=n-s,u=e.snap(f*this.range(.55,.8),Z.floorHeight,3),d=this.chance(.5)?1:-1,g=-d*s/2,_=d*c/2,v=this.box(a+(t?g:0),o+(t?0:g),t?c:r,t?i:c,this.streetY,f,p),y=this.box(a+(t?_:0),o+(t?0:_),t?s:r,t?i:s,this.streetY,u,p);h[l].push(v,y),m&&(this.addRoofDetails(v),this.addRoofDetails(y));return}let g=this.box(a,o,r,i,this.streetY,f,p);h[l].push(g),m&&this.addRoofDetails(g)}addTower(t,n,r,i,a,o,s,c){let l=c?this.facadeNear:this.facadeFar,u=c?this.detailNear:this.detailFar,d=this.streetY,f=r,p=i;if(Math.min(r,i)>=24&&this.chance(.6)){let a=e.snap(this.range(10,20),Z.floorHeight),s=o===`glass`?this.chance(.5)?`office`:`glass`:o;l[s].push(this.box(t,n,r,i,d,a,this.tint(s))),d+=a,f=e.snap(r-this.range(5,9),Z.bayWidth,4),p=e.snap(i-this.range(5,9),Z.bayWidth,4)}let m=Math.max(a-(d-this.streetY),Z.floorHeight*8),h=Math.min(f,p)>=18&&this.chance(.55),g=h?e.snap(m*this.range(.1,.2),Z.floorHeight,2):0,_=m-g,v=this.box(t,n,f,p,d,_,s);l[o].push(v);let y=v;if(h){let r=this.box(t,n,e.snap(f-this.range(5,8),Z.bayWidth,2),e.snap(p-this.range(5,8),Z.bayWidth,2),d+_,g,s);l[o].push(r),y=r}let b=new q(.82,.85,.89),x=y.y+y.height/2;if(u.push(this.box(y.x,y.z,y.width*.55,y.depth*.55,x,this.range(2.5,4.5),b)),this.chance(.3)){let e=this.range(14,34);u.push(this.box(y.x+this.range(-2,2),y.z+this.range(-2,2),.9,.9,x,e,new q(.86,.88,.91)))}}addLandmark(t,n){let r=(t.minX+t.maxX)/2,i=(t.minZ+t.maxZ)/2,a=e.snap(Math.min(up(t),dp(t))*this.range(.7,.9),Z.bayWidth),o=n<op,s=o?this.facadeNear:this.facadeFar,c=o?this.detailNear:this.detailFar,l=this.tint(`glass`),u=this.roofHigh-this.streetY+this.range(170,250),d=this.chance(.5)?Math.PI/4:0,f=d===0?a:a*.72,p=3+ +!!this.chance(.5),m=p===3?[.5,.32,.18]:[.42,.28,.19,.11],h=this.streetY,g=f;for(let t=0;t<p;t++){let n=e.snap(u*m[t],Z.floorHeight,2),a=this.box(r,i,g,g,h,n,l);a.rotation=d,s.glass.push(a),h+=n,g=e.snap(g*this.range(.68,.8),Z.bayWidth,2)}let _=this.box(r,i,1.6,1.6,h,this.range(30,55),new q(.88,.9,.93));_.rotation=d,c.push(_),this.count++}addRoofDetails(e){let t=e.y+e.height/2,{x:n,z:r,width:i,depth:a}=e,o=new q(.9,.92,.94),s=.4,c=.9;if(this.detailNear.push(this.box(n,r-a/2+s/2,i,s,t,c,o),this.box(n,r+a/2-s/2,i,s,t,c,o),this.box(n-i/2+s/2,r,s,a-s*2,t,c,o),this.box(n+i/2-s/2,r,s,a-s*2,t,c,o)),Math.min(i,a)<11)return;let l=Math.min(i-4,this.range(4.5,9)),u=Math.min(a-4,this.range(4,7)),d=n+this.range(-1,1)*(i/2-l/2-1.6),f=r+this.range(-1,1)*(a/2-u/2-1.6);this.detailNear.push(this.box(d,f,l,u,t,this.range(2.6,3.6),new q(.86,.88,.91)));let p=Math.floor(this.range(0,4));if(p===0||i<16)return;let m=new q(.62,.66,.71),h=f>r?r-a/2+2.4:r+a/2-2.4,g=n-(p-1)*1.6;for(let e=0;e<p;e++){let r=g+e*3.2;Math.abs(r-n)>i/2-2.2||this.detailNear.push(this.box(r,h,2.2,1.3,t,1.35,m))}}tint(e){let t=this.random();return e===`glass`?new q(.8+t*.2,.9+this.random()*.1,1):e===`concrete`?new q(.9+t*.08,.91+t*.07,.93+t*.06):new q(.93+t*.07,.94+t*.06,.96+t*.04)}box(e,t,n,r,i,a,o){return{x:e,y:i+a/2,z:t,width:n,height:a,depth:r,rotation:0,color:o}}createGround(e){let t=(this.keepOut.minX+this.keepOut.maxX)/2,n=(this.keepOut.minZ+this.keepOut.maxZ)/2,r=(this.keepOut.maxX-this.keepOut.minX)/2+this.radius+600,i=(this.keepOut.maxZ-this.keepOut.minZ)/2+this.radius+600,a=t-r,o=t+r,s=n-i,c=n+i,l=this.streetY,u=ld.pitch,d=new dr;d.setAttribute(`position`,new $n([a,l,c,o,l,c,o,l,s,a,l,s],3)),d.setAttribute(`normal`,new $n([0,1,0,0,1,0,0,1,0,0,1,0],3)),d.setAttribute(`uv`,new $n([a/u,-c/u,o/u,-c/u,o/u,-s/u,a/u,-s/u],2)),d.setIndex([0,1,2,0,2,3]),this.geometries.push(d);let f=new Fr(d,e.ground);f.name=`city-ground`,f.receiveShadow=!0,f.castShadow=!1,f.matrixAutoUpdate=!1,f.frustumCulled=!1,this.group.add(f)}createMeshes(e){let t=new ai(1,1,1);this.geometries.push(t);let n=[`office`,`glass`,`concrete`];for(let r of n)this.addInstancedMesh(`city-near-${r}`,t,e.facadeInstanced(r),this.facadeNear[r],!0),this.addInstancedMesh(`city-far-${r}`,t,e.facadeInstanced(r),this.facadeFar[r],!1);this.addInstancedMesh(`city-near-details`,t,e.detailInstanced,this.detailNear,!0),this.addInstancedMesh(`city-far-details`,t,e.detailInstanced,this.detailFar,!1);for(let e of n)this.facadeNear[e].length=0,this.facadeFar[e].length=0;this.detailNear.length=0,this.detailFar.length=0}addInstancedMesh(e,t,n,r,i){if(r.length===0)return;let a=new qr(t,n,r.length);a.name=e;let o=new Nt,s=new G,c=new ut,l=new G,u=new G(0,1,0);r.forEach((e,t)=>{s.set(e.x,e.y,e.z),c.setFromAxisAngle(u,e.rotation),l.set(e.width,e.height,e.depth),a.setMatrixAt(t,o.compose(s,c,l)),a.setColorAt(t,e.color)}),a.instanceMatrix.needsUpdate=!0,a.instanceColor&&(a.instanceColor.needsUpdate=!0),a.castShadow=i,a.receiveShadow=i,a.matrixAutoUpdate=!1,a.frustumCulled=!1,this.meshes.push(a),this.group.add(a)}},gp=4,_p=256,vp=class{colliders;originX;originZ;cellSize;columns;rows;cells;visitStamp;currentStamp=0;constructor(e){let t=[];for(let n of e)n.collide!==!1&&t.push({id:t.length,minX:Math.min(n.min[0],n.max[0]),minY:Math.min(n.min[1],n.max[1]),minZ:Math.min(n.min[2],n.max[2]),maxX:Math.max(n.min[0],n.max[0]),maxY:Math.max(n.min[1],n.max[1]),maxZ:Math.max(n.min[2],n.max[2]),noWallRun:n.noWallRun===!0,noClimb:n.noClimb===!0,box:n});this.colliders=t,this.visitStamp=new Int32Array(t.length);let n=1/0,r=1/0,i=-1/0,a=-1/0;for(let e of t)e.minX<n&&(n=e.minX),e.minZ<r&&(r=e.minZ),e.maxX>i&&(i=e.maxX),e.maxZ>a&&(a=e.maxZ);t.length===0&&(n=r=0,i=a=1);let o=Math.max(i-n,a-r,1);this.cellSize=Math.max(gp,o/_p),this.originX=n,this.originZ=r,this.columns=Math.max(1,Math.floor((i-n)/this.cellSize)+1),this.rows=Math.max(1,Math.floor((a-r)/this.cellSize)+1),this.cells=Array(this.columns*this.rows).fill(null);for(let e of t){let t=this.columnOf(e.minX),n=this.columnOf(e.maxX),r=this.rowOf(e.minZ),i=this.rowOf(e.maxZ);for(let a=r;a<=i;a++)for(let r=t;r<=n;r++){let t=a*this.columns+r,n=this.cells[t];n?n.push(e.id):this.cells[t]=[e.id]}}}overlapsBox(e,t,n,r,i,a){if(this.isOutsideGrid(e,n,r,a))return!1;let o=this.columnOf(e),s=this.columnOf(r),c=this.rowOf(n),l=this.rowOf(a),u=this.colliders;for(let d=c;d<=l;d++)for(let c=o;c<=s;c++){let o=this.cells[d*this.columns+c];if(o)for(let s=0;s<o.length;s++){let c=u[o[s]];if(c.minX<r&&c.maxX>e&&c.minY<i&&c.maxY>t&&c.minZ<a&&c.maxZ>n)return!0}}return!1}queryBox(e,t,n,r,i,a,o=[]){if(o.length=0,this.isOutsideGrid(e,n,r,a))return o;let s=this.columnOf(e),c=this.columnOf(r),l=this.rowOf(n),u=this.rowOf(a),d=this.colliders,f=s===c&&l===u,p=f?0:this.nextStamp();for(let m=l;m<=u;m++)for(let l=s;l<=c;l++){let s=this.cells[m*this.columns+l];if(s)for(let c=0;c<s.length;c++){let l=s[c];if(!f){if(this.visitStamp[l]===p)continue;this.visitStamp[l]=p}let u=d[l];u.minX<r&&u.maxX>e&&u.minY<i&&u.maxY>t&&u.minZ<a&&u.maxZ>n&&o.push(u)}}return o}raycast(e,t,n){let r=Math.hypot(t.x,t.y,t.z);if(!(r>0)||!(n>0)||this.colliders.length===0)return null;let i=t.x/r,a=t.y/r,o=t.z/r,s=this.originX+this.columns*this.cellSize,c=this.originZ+this.rows*this.cellSize,l=0,u=n;if(i!==0){let t=(this.originX-e.x)/i,n=(s-e.x)/i;l=Math.max(l,Math.min(t,n)),u=Math.min(u,Math.max(t,n))}else if(e.x<this.originX||e.x>s)return null;if(o!==0){let t=(this.originZ-e.z)/o,n=(c-e.z)/o;l=Math.max(l,Math.min(t,n)),u=Math.min(u,Math.max(t,n))}else if(e.z<this.originZ||e.z>c)return null;if(l>u)return null;let d=e.x+i*l,f=e.z+o*l,p=this.columnOf(d),m=this.rowOf(f),h=i>0?1:-1,g=o>0?1:-1,_=i===0?1/0:this.cellSize/Math.abs(i),v=o===0?1/0:this.cellSize/Math.abs(o),y=this.originX+(p+ +(i>0))*this.cellSize,b=this.originZ+(m+ +(o>0))*this.cellSize,x=i===0?1/0:l+(y-d)/i,S=o===0?1/0:l+(b-f)/o,C=this.nextStamp(),w=this.colliders,T=1/0,E=null,D=0;for(;p>=0&&p<this.columns&&m>=0&&m<this.rows;){let t=this.cells[m*this.columns+p];if(t)for(let r=0;r<t.length;r++){let s=t[r];if(this.visitStamp[s]===C)continue;this.visitStamp[s]=C;let c=w[s],l=-1/0,u=1/0,d=0,f=!1;for(let t=0;t<3;t++){let n=t===0?e.x:t===1?e.y:e.z,r=t===0?i:t===1?a:o,s=t===0?c.minX:t===1?c.minY:c.minZ,p=t===0?c.maxX:t===1?c.maxY:c.maxZ;if(r===0){if(n<=s||n>=p){f=!0;break}continue}let m=(s-n)/r,h=(p-n)/r,g=Math.min(m,h),_=Math.max(m,h);if(g>l&&(l=g,d=t),_<u&&(u=_),l>u){f=!0;break}}if(f||u<0)continue;let p=l<0?0:l;p>n||p>=T||(T=p,E=c,D=l<0?-1:d)}let r=Math.min(x,S);if(T<=r||r>u)break;x<S?(p+=h,x+=_):(m+=g,S+=v)}if(!E)return null;let O={x:0,y:0,z:0};return D===0?O.x=i>0?-1:1:D===1?O.y=a>0?-1:1:D===2?O.z=o>0?-1:1:(O.x=-i,O.y=-a,O.z=-o),{distance:T,point:{x:e.x+i*T,y:e.y+a*T,z:e.z+o*T},normal:O,collider:E}}columnOf(e){let t=Math.floor((e-this.originX)/this.cellSize);return t<0?0:t>=this.columns?this.columns-1:t}rowOf(e){let t=Math.floor((e-this.originZ)/this.cellSize);return t<0?0:t>=this.rows?this.rows-1:t}isOutsideGrid(e,t,n,r){return n<this.originX||r<this.originZ||e>this.originX+this.columns*this.cellSize||t>this.originZ+this.rows*this.cellSize}nextStamp(){return this.currentStamp++,this.currentStamp>=0x7fffffff&&(this.visitStamp.fill(0),this.currentStamp=1),this.currentStamp}},yp=Math.PI/2,bp=Math.PI,xp=-Math.PI/2;function Sp(e,t,n,r,i){return{x0:e,x1:t,z0:n,z1:r,top:i}}var Cp=0,$={A:Sp(-11,11,-30,26,110),B:Sp(-9,9,-51.4,-33,109.5),C:Sp(-8,8,-72,-56,108.5),D:Sp(-8,8,-100,-84,108.5),E:Sp(12.5,37.5,-99,-85,105.5),F:Sp(37.5,53.4,-99,-85,108.1),G:Sp(58,112,-99,-85,107.1),H:Sp(129,151,-99,-79,106.6),I:Sp(135.5,145.5,-75,-56.6,106.6),J:Sp(135.5,151.5,-39.6,-17.6,106.1),K:Sp(124,150,-13,9,105.1),L1:Sp(107,119,-5,9,103.6),L2:Sp(90,102,-5,9,102.1),L3:Sp(73,85,-5,9,100.6),L4:Sp(56,68,-5,9,99.1),L5:Sp(29,51,-8,12,97.6)},wp=Sp(-.7,.7,$.D.z1,$.C.z0,$.C.top),Tp=1.2,Ep=4,Dp=.5,Op=Sp($.G.x1,$.G.x1+Ep,$.G.z0,$.G.z0+Tp,$.G.top),kp=Sp($.I.x0,$.I.x0+Tp,$.I.z1,$.I.z1+Ep,$.I.top),Ap=Sp(101,143,-113,$.G.z0,121),jp=Sp(121.5,$.I.x0,-66,$.J.z1,120),Mp=3,Np=[Op.x1,$.H.x0+Mp],Pp=[kp.z1,$.J.z0+Mp],Fp={north:0,east:-92,wallRun4:$.G.z0+.6,south:137.5,wallRun5:$.I.x0+.6,southExit:138.5,west:2},Ip={from:-3.5,to:-3,height:.45},Lp={from:-12.6,to:-12,height:1},Rp={from:-68.1,to:-67.5,height:1},zp=1.1,Bp={clearance:2.25,thickness:.7},Vp=[{name:`tutorial-duct`,roof:$.A,travel:`-z`,from:-22.5,to:-21,clearance:1.15,lane:Fp.north},{name:`slide-duct-1`,roof:$.G,travel:`x`,from:71,to:72.6,clearance:1.15,lane:Fp.east},{name:`slide-duct-2`,roof:$.G,travel:`x`,from:82.5,to:85.5,clearance:1.05,lane:Fp.east},{name:`slide-duct-3a`,roof:$.G,travel:`x`,from:95.5,to:96.7,clearance:1.15,lane:Fp.east},{name:`slide-duct-3b`,roof:$.G,travel:`x`,from:98.2,to:99.4,clearance:1.15,lane:Fp.east},{name:`combo-duct`,roof:$.J,travel:`z`,from:-29,to:-27.4,clearance:1.15,lane:Fp.southExit}];function Hp(e,t,n,r){return{name:e,kind:t,gap:r.x0>=n.x1?r.x0-n.x1:n.x0-r.x1,rise:r.top-n.top,landingRoom:r.x1-r.x0}}function Up(e,t,n,r){return{name:e,kind:t,gap:r.z0>=n.z1?r.z0-n.z1:n.z0-r.z1,rise:r.top-n.top,landingRoom:r.z1-r.z0}}Up(`A -> B (tutorial gap)`,`plain`,$.A,$.B),Up(`B -> C`,`plain`,$.B,$.C),Hp(`D -> E (drop)`,`plain`,$.D,$.E),Hp(`F -> G`,`plain`,$.F,$.G),Hp(`G -> H (wall run, wall on the left)`,`wallrun`,Op,$.H),Up(`H -> I`,`plain`,$.H,$.I),Up(`I -> J (wall run, wall on the right)`,`wallrun`,kp,$.J),Up(`J -> K`,`plain`,$.J,$.K),Hp(`K -> L1`,`plain`,$.K,$.L1),Hp(`L1 -> L2`,`plain`,$.L1,$.L2),Hp(`L2 -> L3`,`plain`,$.L2,$.L3),Hp(`L3 -> L4`,`plain`,$.L3,$.L4),Hp(`L4 -> L5 (finish roof)`,`plain`,$.L4,$.L5),$.F.top-$.E.top;var Wp=7,Gp=.8,Kp=.6,qp=.35,Jp=1.1,Yp=.1,Xp=.12;function Zp(e,t){let n=[e];for(let[e,r]of t){let t=[];for(let[i,a]of n)r<=i||e>=a?t.push([i,a]):(e>i&&t.push([i,e]),r<a&&t.push([r,a]));n=t}return n.filter(([e,t])=>t-e>.05)}function Qp(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}var $p=class{boxes=[];decor=[];box(e,t,n,r,i=`plain`,a={}){this.boxes.push({min:t,max:n,mat:r,style:i,name:e,...a})}tower(e,t,n,r=.2,i=`white`){this.box(`${e}:body`,[t.x0+r,Cp,t.z0+r],[t.x1-r,t.top-Gp,t.z1-r],n===`glass`?`glass`:`white`,`building`,{facade:n,noWallRun:!0}),this.box(`${e}:roof`,[t.x0,t.top-Gp,t.z0],[t.x1,t.top,t.z1],i,`roof`,{noWallRun:!0})}wallRunTower(e,t,n,r,i){let a=r===`x`?t.x0:t.z0,o=r===`x`?t.x1:t.z1,s=[[`body-before`,a,i[0],!1],[`body`,i[0],i[1],!0],[`body-after`,i[1],o,!1]];for(let[i,a,o,c]of s){if(o-a<.05)continue;let s=r===`x`?[a,Cp,t.z0]:[t.x0,Cp,a],l=r===`x`?[o,t.top-Gp,t.z1]:[t.x1,t.top-Gp,o];this.box(`${e}:${i}`,s,l,n===`glass`?`glass`:`white`,`building`,c?{facade:n}:{facade:n,noWallRun:!0})}this.box(`${e}:roof`,[t.x0,t.top-Gp,t.z0],[t.x1,t.top,t.z1],`white`,`roof`,{noWallRun:!0})}edges(e,t,n){let r=e=>{let r=n[e];return r?Zp(e===`n`||e===`s`?[t.x0,t.x1]:[t.z0,t.z1],r.gaps??[]):[]},i=e=>n[e]?.kind===`railing`?0:qp,a=r(`n`),o=r(`s`),s=r(`w`),c=r(`e`),l=(e,t)=>e.some(([e,n])=>t>=e-1e-6&&t<=n+1e-6);for(let u of[`n`,`s`,`w`,`e`]){let d=n[u];if(!d)continue;let f=u===`n`||u===`s`,p=d.kind===`railing`,m=p?Yp:qp,h=p?Xp:0,g=p?Jp:Kp,_=0;for(let[n,v]of r(u)){if(f)p&&(n<=t.x0+1e-6&&l(s,u===`n`?t.z0:t.z1)&&(n=t.x0+i(`w`)),v>=t.x1-1e-6&&l(c,u===`n`?t.z0:t.z1)&&(v=t.x1-i(`e`)));else{let e=u===`w`?t.x0:t.x1;n<=t.z0+1e-6&&l(a,e)&&(n=t.z0+i(`n`)),v>=t.z1-1e-6&&l(o,e)&&(v=t.z1-i(`s`))}if(v-n<.05)continue;let r,y;u===`n`?(r=[n,t.top,t.z0+h],y=[v,t.top+g,t.z0+h+m]):u===`s`?(r=[n,t.top,t.z1-h-m],y=[v,t.top+g,t.z1-h]):u===`w`?(r=[t.x0+h,t.top,n],y=[t.x0+h+m,t.top+g,v]):(r=[t.x1-h-m,t.top,n],y=[t.x1-h,t.top+g,v]),this.box(`${e}:${d.kind}-${u}${_++}`,r,y,p?`metal`:`white`,p?`railing`:`plain`)}}}stairHut(e,t,n,r,i,a,o,s){let c=2.9;this.box(`${e}:body`,[t,a,n],[r,a+c,i],`panel`,`plain`,{noWallRun:!0}),this.box(`${e}:cap`,[t-.15,a+c,n-.15],[r+.15,a+c+.14,i+.15],`white`,`roof`,{noWallRun:!0});let l=.05,u=(t+r)/2,d=(n+i)/2,f=(s,c,l,f,p)=>{let m=.55+s,h=a+2.15+s,g,_;o===`n`?(g=[u-m,a,n-l],_=[u+m,h,n-c]):o===`s`?(g=[u-m,a,i+c],_=[u+m,h,i+l]):o===`w`?(g=[t-l,a,d-m],_=[t-c,h,d+m]):(g=[r+c,a,d-m],_=[r+l,h,d+m]),this.box(`${e}:${p}`,g,_,f,`plain`,{collide:!1})};f(.09,0,l*.5,`dark`,`door-frame`),f(0,l*.5,l,s,`door`)}acUnit(e,t,n,r,i,a,o=1.3){this.box(e,[t,a,n],[r,a+o,i],`metal`,`acUnit`)}skylight(e,t,n,r,i,a){this.box(e,[t,a,n],[r,a+.22,i],`glass`,`glassPanel`)}slideDuct(e,t,n){let r=e.roof,i=r.top+e.clearance,a=i+zp,o=e.travel===`x`,s=o?r.z0:r.x0,c=o?r.z1:r.x1,l=(t,n,r,s)=>{if(r-n<.05)return;let c=o?[e.from,i,n]:[n,i,e.from],l=o?[e.to,a,r]:[r,a,e.to];this.box(`${e.name}:${t}`,c,l,s,`vent`,{noClimb:!0,noWallRun:!0})};t?(l(`left`,s,t[0],`white`),l(`red`,t[0],t[1],`red`),l(`right`,t[1],c,`white`)):l(`red`,s,c,`red`);let u=(e.from+e.to)/2,d=Math.min(.2,(e.to-e.from)/2);n.forEach((t,n)=>{let a=o?[u-d,r.top,t-.15]:[t-.15,r.top,u-d],s=o?[u+d,i,t+.15]:[t+.15,i,u+d];this.box(`${e.name}:post${n}`,a,s,`gray`,`plain`,{noClimb:!0,noWallRun:!0})})}redDeck(e,t,n){let r=.3;this.box(`${e}:deck`,[t.x0,t.top-r,t.z0],[t.x1,t.top,t.z1],`red`,`roof`);let i=(i,a)=>{let o=n?[t.x0,t.top-.85,a]:[a,t.top-.85,t.z0],s=n?[t.x1,t.top-r,a+.18]:[a+.18,t.top-r,t.z1];this.box(`${e}:${i}`,o,s,`gray`,`plain`,{collide:!1})};n?(i(`girder-a`,t.z0+.12),i(`girder-b`,t.z1-.3)):(i(`girder-a`,t.x0+.12),i(`girder-b`,t.x1-.3))}mark(e,t,n,r,i,a,o,s=`red`){this.decor.push({type:`floorMark`,shape:e,center:[t,n,r],width:i,length:a,yaw:o,mat:s})}takeOff(e,t,n,r,i){let a=-Math.sin(r),o=-Math.cos(r);this.mark(`rect`,e-a*.3,t,n-o*.3,i,.5,r),this.mark(`chevrons`,e-a*3.4,t,n-o*3.4,Math.min(1.8,i*.6),3.6,r)}pipe(e,t,n,r){this.decor.push({type:`pipe`,from:e,to:t,radius:n,mat:r})}dressOffRouteRoof(e,t,n){let r=Qp(n);this.edges(e,t,{n:{kind:`parapet`},s:{kind:`parapet`},w:{kind:`parapet`},e:{kind:`parapet`}});let i=t.x1-t.x0,a=t.z1-t.z0,o=3.5,s=t.z1-1.7-o,c=t.x0+1.5+r()*Math.max(0,i-7);this.box(`${e}:core`,[c,t.top,s],[c+4,t.top+3.2,s+o],`panel`,`plain`,{noWallRun:!0}),this.decor.push({type:`antenna`,base:[c+2,t.top+3.2,s+o/2],height:6+r()*6});let l=s-1-t.z0,u=2+Math.floor(r()*3),d=i>=a;for(let n=0;n<u;n++){let a=(n+.5)/u,o=d?t.x0+2+a*(i-4):t.x0+2.2+r()*Math.max(0,i-4.4),s=d?t.z0+2+r()*Math.max(0,l-3.2):t.z0+2+a*Math.max(0,l-3.2);this.acUnit(`${e}:ac${n}`,o-1.1,s-.8,o+1.1,s+.8,t.top,1.2+r()*.4)}let f=.9+r()*.3,p=c+4+f+.8<t.x1-.6?c+4+f+.8:c-f-.8;this.decor.push({type:`fan`,center:[p,t.top,s+o/2],radius:f})}};function em(e,t,n,r,i){return{min:[Math.min(e,t),i-.5,Math.min(n,r)],max:[Math.max(e,t),i+4.5,Math.max(n,r)]}}function tm(){let e=new $p,{A:t,B:n,C:r,D:i,E:a,F:o,G:s,H:c,I:l,J:u,K:d,L1:f,L2:p,L3:m,L4:h,L5:g}=$,[_,v,y,b,x,S]=Vp,C=[],w=(e,t)=>{C.push({trigger:e,text:t})};e.tower(`roof-A`,t,`office`),e.edges(`roof-A`,t,{s:{kind:`parapet`},w:{kind:`parapet`},e:{kind:`parapet`},n:{kind:`parapet`,gaps:[[-3,3]]}}),e.stairHut(`roof-A:hut`,-3,21.8,3,25.65,t.top,`n`,`dark`),e.decor.push({type:`antenna`,base:[1.8,t.top+3.04,24.2],height:7});let T=t.x0+qp,E=t.x1-qp;{let n=Ip,r=t.top+n.height;e.box(`tutorial-curb:left`,[T,t.top,n.from],[-2,r,n.to],`metal`,`vent`),e.box(`tutorial-curb:red`,[-2,t.top,n.from],[2,r,n.to],`red`,`vent`),e.box(`tutorial-curb:right`,[2,t.top,n.from],[E,r,n.to],`metal`,`vent`)}{let n=Lp,r=t.top+n.height;e.box(`tutorial-vault:left`,[T,t.top,n.from],[-2.5,r,n.to],`white`),e.box(`tutorial-vault:red`,[-2.5,t.top,n.from],[2.5,r,n.to],`red`),e.box(`tutorial-vault:right`,[2.5,t.top,n.from],[E,r,n.to],`white`)}e.slideDuct(_,[-4,4],[T+.15,-4.2,4.2,E-.15]),e.acUnit(`roof-A:ac0`,5.6,15.2,8,17,t.top),e.acUnit(`roof-A:ac1`,5.6,17.8,8,19.6,t.top),e.acUnit(`roof-A:ac2`,5.6,6.4,9.4,8.2,t.top,1.5),e.skylight(`roof-A:skylight0`,-9.4,14.5,-5.6,19.5,t.top),e.skylight(`roof-A:skylight1`,-9.4,6.5,-5.6,11.5,t.top),e.skylight(`roof-A:skylight2`,-9.4,-9.6,-5.6,-5.6,t.top),e.acUnit(`roof-A:ac3`,6.2,-9.4,8.6,-7.6,t.top),e.acUnit(`roof-A:ac4`,6.2,-27.4,9.6,-25.4,t.top,1.5),e.box(`roof-A:vent-stack`,[-8.6,t.top,-26.8],[-7.2,t.top+1.7,-25.4],`metal`,`vent`),e.pipe([T+.14,t.top+.42,21],[T+.14,t.top+.42,-29.4],.09,`red`),e.box(`roof-A:vent-run0`,[3.15,t.top,23],[E-.7,t.top+.5,23.7],`white`,`vent`),e.box(`roof-A:vent-run1`,[E-.7,t.top,10.5],[E,t.top+.5,23.7],`white`,`vent`),e.box(`roof-A:vent-riser`,[E-.9,t.top,9.5],[E,t.top+1.5,10.5],`metal`,`vent`),e.pipe([E-.12,t.top+.3,9.2],[E-.12,t.top+.3,-3.9],.07,`metal`),e.mark(`arrow`,0,t.top,12,1.5,4.2,0),e.mark(`chevrons`,0,t.top,-8.4,1.6,3.2,0),e.mark(`chevrons`,0,t.top,-17.4,1.6,3.2,0),e.takeOff(0,t.top,t.z0,0,6),w(em(t.x0,t.x1,13,t.z1,t.top),`[W][A][S][D] Move   [MOUSE] Look`),w(em(t.x0,t.x1,5,13,t.top),`[SHIFT] Sprint`),w(em(t.x0,t.x1,Ip.to,5,t.top),`[SPACE] Jump`),w(em(t.x0,t.x1,Lp.to,Ip.from,t.top),`[E] Vault`),w(em(t.x0,t.x1,_.to,Lp.from,t.top),`[C] or [CTRL] Slide`),w(em(t.x0,t.x1,t.z0-1.5,_.from,t.top),`[SHIFT] + [SPACE] Sprint and jump the gap`),e.tower(`roof-B`,n,`concrete`),e.edges(`roof-B`,n,{s:{kind:`parapet`,gaps:[[-6,6]]},n:{kind:`parapet`,gaps:[[-3,3]]},w:{kind:`parapet`},e:{kind:`parapet`}}),e.acUnit(`roof-B:ac0`,4.8,-49.6,7.2,-47.8,n.top),e.acUnit(`roof-B:ac1`,4.8,-47,7.2,-45.2,n.top),e.skylight(`roof-B:skylight`,-7.6,-45.5,-4.6,-39.5,n.top),e.takeOff(0,n.top,n.z0,0,6),w(em(n.x0,n.x1,-46,n.z1,n.top),`[R] Restart from checkpoint`),w(em(n.x0,n.x1,n.z0-1.5,-46,n.top),`[SHIFT] Sprint - the gaps ahead need a running jump`),e.tower(`roof-C`,r,`glass`),e.edges(`roof-C`,r,{s:{kind:`parapet`,gaps:[[-6,6]]},n:{kind:`parapet`,gaps:[[-1.5,1.5]]},w:{kind:`railing`},e:{kind:`railing`}}),e.stairHut(`roof-C:hut`,-7.3,-66.5,-3.9,-62,r.top,`e`,`dark`),e.acUnit(`roof-C:ac0`,4.4,-63.6,6.8,-61.8,r.top),e.skylight(`roof-C:skylight`,3.6,-70.2,6.8,-66.4,r.top),e.mark(`chevrons`,0,r.top,-68.6,1.4,3.4,0),e.redDeck(`bridge`,wp,!1),e.tower(`roof-D`,i,`office`),e.edges(`roof-D`,i,{s:{kind:`parapet`,gaps:[[-1.5,1.5]]},n:{kind:`parapet`},w:{kind:`parapet`},e:{kind:`parapet`,gaps:[[-95,-89]]}}),e.stairHut(`roof-D:hut`,-7.3,-99.3,-3.3,-95.6,i.top,`e`,`dark`),e.decor.push({type:`antenna`,base:[-5.3,i.top+3.04,-97.4],height:9}),e.acUnit(`roof-D:ac0`,3.6,-99.2,6,-97.4,i.top),e.mark(`arrow`,-.4,i.top,Fp.east,1.7,4.4,xp),e.pipe([i.x0+qp+.14,i.top+.42,-84.6],[i.x0+qp+.14,i.top+.42,-99.5],.09,`red`),e.takeOff(i.x1,i.top,Fp.east,xp,6),e.tower(`roof-E`,a,`concrete`),e.edges(`roof-E`,a,{n:{kind:`parapet`},s:{kind:`parapet`}}),e.acUnit(`roof-E:ac0`,15.5,a.z0+.8,17.9,a.z0+2.6,a.top),e.acUnit(`roof-E:ac1`,18.7,a.z0+.8,21.1,a.z0+2.6,a.top),e.acUnit(`roof-E:ac2`,21.9,a.z0+.8,24.3,a.z0+2.6,a.top),e.skylight(`roof-E:skylight0`,16,a.z1-3.6,21,a.z1-1.2,a.top),e.skylight(`roof-E:skylight1`,24,a.z1-3.6,29,a.z1-1.2,a.top),e.box(`roof-E:vent-run`,[25.6,a.top,a.z0+qp],[34.4,a.top+.55,a.z0+qp+.8],`white`,`vent`),e.box(`roof-E:vent-riser`,[34.4,a.top,a.z0+qp],[35.4,a.top+1.4,a.z0+qp+1],`metal`,`vent`),e.pipe([12,a.top+.42,a.z1-qp-.14],[37.2,a.top+.42,a.z1-qp-.14],.09,`red`),e.mark(`chevrons`,31.5,a.top,Fp.east,1.8,3.6,xp),w(em(26,a.x1,a.z0,a.z1,a.top),`[SPACE] Jump at the red ledge - you grab it and climb up`),e.tower(`roof-F`,o,`glass`,0),e.edges(`roof-F`,o,{w:{kind:`parapet`,gaps:[[-95,-89]]},e:{kind:`parapet`,gaps:[[-95,-89]]},n:{kind:`railing`},s:{kind:`railing`}}),e.box(`ledge:panel`,[o.x0-.04,a.top,-95],[o.x0,o.top-.02,-89],`red`,`plain`,{collide:!1}),e.mark(`rect`,o.x0+.3,o.top,Fp.east,6,.5,xp),e.stairHut(`roof-F:hut`,43.5,o.z0+.4,47.5,o.z0+3.6,o.top,`w`,`red`),e.decor.push({type:`antenna`,base:[45.5,o.top+3.04,o.z0+2],height:8}),e.acUnit(`roof-F:ac0`,41,o.z1-2.4,43.4,o.z1-.6,o.top),e.takeOff(o.x1,o.top,Fp.east,xp,6),e.tower(`roof-G`,s,`office`),e.edges(`roof-G`,s,{n:{kind:`parapet`,gaps:[[Ap.x0,s.x1]]},s:{kind:`parapet`},e:{kind:`parapet`,gaps:[[Op.z0,Op.z1+Dp]]}});{let t=s.z0+qp+.15,n=s.z1-qp-.15,r=[Fp.east-3.5,Fp.east+3.5];e.slideDuct(v,r,[t,n]),e.slideDuct(y,r,[t,n]),e.slideDuct(b,r,[t,n]),e.slideDuct(x,r,[t,n]);for(let[r,i]of[y.from+.4,y.to-.4].entries())for(let[a,o]of[t,n].entries())e.box(`${y.name}:end-post${r}${a}`,[i-.15,s.top,o-.15],[i+.15,s.top+y.clearance,o+.15],`gray`,`plain`,{noClimb:!0,noWallRun:!0});for(let t of[v,y,b])e.mark(`chevrons`,t.from-3.4,s.top,Fp.east,1.8,3.6,xp);e.acUnit(`roof-G:ac0`,73.3,t+.1,75.7,t+1.9,s.top),e.acUnit(`roof-G:ac1`,74,n-1.9,76.4,n-.1,s.top),e.acUnit(`roof-G:ac2`,86.2,t+.1,88.6,t+1.9,s.top,1.5),e.acUnit(`roof-G:ac3`,86.9,n-1.9,89.3,n-.1,s.top),e.skylight(`roof-G:skylight`,63,n-3.2,67,n-.4,s.top),e.pipe([s.x0+1,s.top+.42,s.z1-qp-.14],[101.5,s.top+.42,s.z1-qp-.14],.09,`red`),e.acUnit(`roof-G:ac4`,106.6,n-1.9,109.8,n-.1,s.top,1.5),e.skylight(`roof-G:skylight2`,104.5,-91.5,108.5,-88.5,s.top)}w(em(s.x0,v.from,s.z0,s.z1,s.top),`[C] Slide under the red ducts - keep your speed`),e.wallRunTower(`wallrun-tower-W`,Ap,`concrete`,`x`,Np),e.dressOffRouteRoof(`wallrun-tower-W`,Ap,11),e.redDeck(`wallrun4-plank`,Op,!0),e.box(`wallrun4:panel`,[Np[0],s.top+.25,Ap.z1],[Np[1],s.top+3.1,Ap.z1+.04],`red`,`plain`,{collide:!1}),e.pipe([Ap.x0+.5,s.top+3.6,Ap.z1+.12],[Ap.x1-.5,s.top+3.6,Ap.z1+.12],.1,`red`),e.mark(`arrow`,102.6,s.top,-95.4,1.6,4.2,xp+.62),e.mark(`chevrons`,s.x1-2.6,s.top,s.z0+Tp/2,.9,3.6,xp),e.mark(`rect`,Op.x1-.3,Op.top,Op.z0+Tp/2,Tp,.36,xp,`white`),w(em(Ap.x0,Op.x1+1.5,s.z0,s.z1,s.top),`[SPACE] Jump off the red plank and ride the red wall to the far roof`),e.tower(`roof-H`,c,`glass`),e.edges(`roof-H`,c,{n:{kind:`parapet`,gaps:[[c.x0,Ap.x1]]},e:{kind:`railing`},s:{kind:`parapet`,gaps:[[l.x0+.4,l.x0+5.6]]}}),e.stairHut(`roof-H:hut`,146.2,-96.5,150.4,-92.3,c.top,`w`,`red`),e.decor.push({type:`antenna`,base:[148.3,c.top+3.04,-94.4],height:8}),e.acUnit(`roof-H:ac0`,146.4,-85.4,150.2,-83.4,c.top,1.5),e.skylight(`roof-H:skylight`,130.5,-88,134,-82.5,c.top),e.mark(`arrow`,135.6,c.top,-94.6,1.7,4.4,bp+.75),e.takeOff(l.x0+3,c.top,c.z1,bp,5.2),e.wallRunTower(`wallrun-tower-W2`,jp,`office`,`z`,Pp),e.dressOffRouteRoof(`wallrun-tower-W2`,jp,23),e.tower(`roof-I`,l,`concrete`),e.edges(`roof-I`,l,{w:{kind:`parapet`,gaps:[[jp.z0,l.z1]]},e:{kind:`railing`},s:{kind:`parapet`,gaps:[[kp.x0,kp.x1+Dp]]}});{let t=Rp,n=l.x0+qp,r=l.x1-Xp-Yp;e.box(`combo-vault`,[n,l.top,t.from],[r,l.top+t.height,t.to],`red`);let i=l.top+Bp.clearance,a={noClimb:!0,noWallRun:!0};e.box(`combo-vault:duct`,[l.x0,i,t.from-.1],[l.x1,i+Bp.thickness,t.to+.1],`white`,`vent`,a),e.box(`combo-vault:post0`,[l.x0,l.top+Kp,t.from+.1],[n+.3,i,t.to-.1],`gray`,`plain`,a),e.box(`combo-vault:post1`,[r-.3,l.top+t.height,t.from+.1],[l.x1,i,t.to-.1],`gray`,`plain`,a)}e.mark(`chevrons`,Fp.south,l.top,-71.4,1.6,3,bp),e.mark(`arrow`,137,l.top,-63.9,1.4,3.4,bp-.35),e.mark(`chevrons`,l.x0+Tp/2,l.top,l.z1-2.6,.9,3.6,bp),e.redDeck(`wallrun5-plank`,kp,!1),e.mark(`rect`,kp.x0+Tp/2,kp.top,kp.z1-.3,Tp,.36,bp,`white`),e.box(`wallrun5:panel`,[jp.x1,l.top+.25,Pp[0]],[jp.x1+.04,l.top+3.1,Pp[1]],`red`,`plain`,{collide:!1}),e.pipe([jp.x1+.12,l.top+3.6,jp.z0+.5],[jp.x1+.12,l.top+3.6,jp.z1-.5],.1,`red`),e.acUnit(`roof-I:ac0`,142.4,-60.4,144.8,-58.4,l.top),w(em(l.x0,l.x1,l.z0,Rp.from,l.top),`[E] Vault the red barrier`),w(em(l.x0,l.x1,Rp.to,kp.z1+1.5,l.top),`[SPACE] Jump off the plank and wall-run the red wall on your right`),e.tower(`roof-J`,u,`glass`),e.edges(`roof-J`,u,{e:{kind:`parapet`},s:{kind:`parapet`,gaps:[[u.x0,141.1]]}}),e.slideDuct(S,[u.x0,Fp.southExit+3.5],[u.x1-qp-.15]),e.mark(`chevrons`,Fp.southExit,u.top,S.from-3,1.8,3.2,bp),e.acUnit(`roof-J:ac0`,147.4,-24.6,150.6,-22.6,u.top,1.5),e.takeOff(Fp.southExit,u.top,u.z1,bp,5.2),w(em(u.x0,u.x1,u.z0,S.from,u.top),`[C] Slide`),e.tower(`roof-K`,d,`office`),e.edges(`roof-K`,d,{n:{kind:`parapet`,gaps:[[131,146]]},e:{kind:`railing`},s:{kind:`parapet`},w:{kind:`parapet`,gaps:[[-1,5]]}}),e.stairHut(`roof-K:hut`,136.2,4.9,140.8,8.65,d.top,`n`,`red`),e.decor.push({type:`antenna`,base:[139.6,d.top+3.04,7],height:9}),e.acUnit(`roof-K:ac0`,146.2,-11.8,149.2,-9.8,d.top,1.5),e.acUnit(`roof-K:ac1`,144.6,5.6,147,7.4,d.top),e.box(`roof-K:vent-run`,[143.4,d.top,-.6],[149.6,d.top+.55,.2],`white`,`vent`),e.skylight(`roof-K:skylight`,126,-11.5,130,-7.5,d.top),e.mark(`arrow`,135.2,d.top,-1.6,1.7,4.4,yp-.55),e.takeOff(d.x0,d.top,Fp.west,yp,6),w(em(d.x0,d.x1,d.z0,d.z1,d.top),`[SHIFT] Final sprint - head for the red gate`),[[`roof-L1`,f,`glass`],[`roof-L2`,p,`concrete`],[`roof-L3`,m,`office`],[`roof-L4`,h,`glass`]].forEach(([t,n,r],i)=>{e.tower(t,n,r),e.edges(t,n,{n:{kind:i%2==0?`parapet`:`railing`},s:{kind:i%2==0?`railing`:`parapet`}}),e.acUnit(`${t}:ac`,n.x0+4.4,n.z1-2.6,n.x0+6.8,n.z1-.9,n.top,1.2),e.takeOff(n.x0,n.top,Fp.west,yp,5)}),e.tower(`roof-L5`,g,`office`),e.edges(`roof-L5`,g,{n:{kind:`parapet`},s:{kind:`parapet`},w:{kind:`parapet`}});{let t=36.7,n=37.3,r=g.z0+qp+.6,i=g.z1-qp-.6,a=g.top+5;e.box(`finish-gate:pillar-n`,[t,g.top,r-.6],[n,a,r],`red`,`plain`,{noWallRun:!0}),e.box(`finish-gate:pillar-s`,[t,g.top,i],[n,a,i+.6],`red`,`plain`,{noWallRun:!0}),e.box(`finish-gate:beam`,[t,a,r-.6],[n,a+.7,i+.6],`red`),e.decor.push({type:`beacon`,base:[34.5,g.top,r+.4],height:30,mat:`red`}),e.decor.push({type:`beacon`,base:[34.5,g.top,i-.4],height:30,mat:`red`}),e.mark(`chevrons`,43,g.top,Fp.west,2.6,7,yp),e.mark(`stripe`,37,g.top,(r+i)/2,i-r,.7,yp)}e.stairHut(`roof-L5:hut`,30,4.4,33.6,8.4,g.top,`e`,`dark`),e.acUnit(`roof-L5:ac0`,30.4,-5.4,33.4,-3.4,g.top,1.5);let D=[[`tower-north-1`,Sp(12,50,-120,-106,128),`glass`,31],[`tower-north-2`,Sp(62,94,-120,-108,117),`office`,37],[`tower-core-1`,Sp(22,46,-70,-44,138),`glass`,41],[`tower-core-2`,Sp(56,82,-71,-45,114),`office`,43],[`tower-core-3`,Sp(92,113,-70,-38,112),`concrete`,47],[`tower-core-4`,Sp(58,100,-37,-24,119),`glass`,53],[`tower-core-5`,Sp(18,48,-37,-23,123),`office`,59],[`tower-core-6`,Sp(104,118,-34,-19,126),`concrete`,67],[`tower-northwest`,Sp(-17,8,-121,-106,131),`concrete`,71],[`tower-south-1`,Sp(60,104,22,34,78),`concrete`,61],[`tower-south-2`,Sp(112,156,18,34,74),`office`,73],[`tower-south-3`,Sp(16,54,21,35,80),`glass`,79]];for(let[t,n,r,i]of D)e.tower(t,n,r,.3),e.dressOffRouteRoof(t,n,i);e.decor.push({type:`crane`,base:[102,112,-46],height:30,jibLength:34,yaw:.9}),e.decor.push({type:`crane`,base:[84,78,28],height:48,jibLength:30,yaw:-2});let O=[{index:0,label:`MOVEMENT TUTORIAL`,trigger:em(t.x0,t.x1,13,t.z1,t.top),spawn:{position:[Fp.north,t.top,19],yaw:0}},{index:1,label:`ROOFTOP JUMPS`,trigger:em(n.x0,n.x1,n.z0,n.z1,n.top),spawn:{position:[Fp.north,n.top,-38],yaw:0}},{index:2,label:`SLIDING CHALLENGE`,trigger:em(s.x0,67,s.z0,s.z1,s.top),spawn:{position:[61.5,s.top,Fp.east],yaw:xp}},{index:3,label:`WALL RUN`,trigger:em(101.5,110,s.z0,s.z1,s.top),spawn:{position:[104.5,s.top,Fp.wallRun4],yaw:xp}},{index:4,label:`PARKOUR COMBINATION`,trigger:em(c.x0,c.x1,c.z0,c.z1,c.top),spawn:{position:[Fp.south,c.top,-93],yaw:bp}},{index:5,label:`FINAL SPRINT`,trigger:em(d.x0,d.x1,d.z0,d.z1,d.top),spawn:{position:[141,d.top,Fp.west],yaw:yp}}];e.decor.push({type:`beacon`,base:[-7.6,n.top,-35],height:12,mat:`red`}),e.decor.push({type:`beacon`,base:[60,s.top,s.z1-1.2],height:12,mat:`red`}),e.decor.push({type:`beacon`,base:[105.5,s.top,s.z1-1.2],height:12,mat:`red`}),e.decor.push({type:`beacon`,base:[144.6,c.top,-97.8],height:12,mat:`red`}),e.decor.push({type:`beacon`,base:[148.6,d.top,-6.5],height:12,mat:`red`});let k=em(g.x0+.5,37.3,g.z0,g.z1,g.top),A=[[t,n],[n,r,i,a,o,s],[s],[s,c],[c,l,u,d],[d,f,p,m,h,g]],ee=Math.min(...Object.values($).map(e=>e.top))-Wp-4,j=[],M=1/0;for(let e of A)M=Math.min(M,Math.min(...e.map(e=>e.top))-Wp),j.push(Math.max(ee,M));return{name:`ROOFTOP FLOW - Skyline Loop`,boxes:e.boxes,decor:e.decor,checkpoints:O,finish:k,hints:C,killY:ee,bounds:{min:[-19,Cp,-123],max:[159,142,37]},streetY:Cp,sectionKillY:j}}var nm={menu:[`playing`],playing:[`paused`,`finished`,`menu`],paused:[`playing`,`menu`],finished:[`playing`,`menu`]},rm=class{currentPhase=`menu`;clockStage=`armed`;clockSteps=0;splits=new Map;fallCount=0;result=null;get phase(){return this.currentPhase}setPhase(e){let t=this.currentPhase;return e===t?!0:nm[t].includes(e)?(this.currentPhase=e,!0):!1}get clock(){return this.clockStage}get timeMs(){return this.clockSteps*Fc*1e3}get runInProgress(){return(this.currentPhase===`playing`||this.currentPhase===`paused`)&&this.clockStage===`running`}resetRun(){this.clockStage=`armed`,this.clockSteps=0,this.splits.clear(),this.fallCount=0,this.result=null}startClock(){this.clockStage===`armed`&&(this.clockStage=`running`)}tickStep(){this.clockStage===`running`&&this.clockSteps++}recordSplit(e){let t=this.timeMs;return this.splits.set(e,t),t}getSplit(e){return this.splits.get(e)??null}recordFall(){this.fallCount++}get falls(){return this.fallCount}completeRun(){if(this.result!==null)return this.result;this.clockStage=`stopped`;let e=Math.max(1,Math.round(this.timeMs)),t=bf(),n=t===null||e<t;return n&&xf(e),this.result={timeMs:e,previousBestMs:t,isNewBest:n},this.result}get lastResult(){return this.result}},im=89*Math.PI/180,am=5e3,om=600,sm={KeyW:`forward`,ArrowUp:`forward`,KeyS:`back`,ArrowDown:`back`,KeyA:`left`,ArrowLeft:`left`,KeyD:`right`,ArrowRight:`right`,ShiftLeft:`sprint`,ShiftRight:`sprint`,Space:`jump`,ControlLeft:`slide`,ControlRight:`slide`,KeyC:`slide`,KeyE:`interact`,KeyR:`restart`},cm=new Set([`forward`,`back`,`left`,`right`,`sprint`]),lm=new Set([`F5`,`F11`,`F12`]);function um(){return{moveX:0,moveZ:0,sprint:!1,jumpHeld:!1,jumpPressed:!1,slideHeld:!1,slidePressed:!1,interactPressed:!1,yaw:0,pitch:0}}function dm(e){return e.moveX!==0||e.moveZ!==0||e.jumpPressed||e.jumpHeld||e.slidePressed||e.slideHeld||e.interactPressed}var fm=class{yaw=0;pitch=0;canvas;callbacks;enabled=!1;sensitivity=1;heldKeys=new Set;awaitingFirstMove=!0;jumpQueued=!1;slideQueued=!1;interactQueued=!1;constructor(e,t){this.canvas=e,this.callbacks=t,window.addEventListener(`keydown`,this.onKeyDown),window.addEventListener(`keyup`,this.onKeyUp),window.addEventListener(`blur`,this.onFocusLost),window.addEventListener(`beforeunload`,this.onFocusLost),document.addEventListener(`visibilitychange`,this.onVisibilityChange),document.addEventListener(`mousemove`,this.onMouseMove),window.addEventListener(`wheel`,this.onWheel,{passive:!1}),e.addEventListener(`contextmenu`,this.onContextMenu)}dispose(){window.removeEventListener(`keydown`,this.onKeyDown),window.removeEventListener(`keyup`,this.onKeyUp),window.removeEventListener(`blur`,this.onFocusLost),window.removeEventListener(`beforeunload`,this.onFocusLost),document.removeEventListener(`visibilitychange`,this.onVisibilityChange),document.removeEventListener(`mousemove`,this.onMouseMove),window.removeEventListener(`wheel`,this.onWheel),this.canvas.removeEventListener(`contextmenu`,this.onContextMenu),this.releaseAll()}setEnabled(e){if(e!==this.enabled&&(this.enabled=e,this.clearPresses(),e)){this.awaitingFirstMove=!0;for(let e of this.heldKeys)cm.has(sm[e])||this.heldKeys.delete(e)}}setSensitivity(e){Number.isFinite(e)&&e>0&&(this.sensitivity=e)}setLook(e,t){this.yaw=e,this.pitch=Math.min(im,Math.max(-im,t))}releaseAll(){this.heldKeys.clear(),this.clearPresses()}clearPresses(){this.jumpQueued=!1,this.slideQueued=!1,this.interactQueued=!1}sample(e){let t=+!!this.isHeld(`right`),n=+!!this.isHeld(`left`),r=+!!this.isHeld(`forward`),i=+!!this.isHeld(`back`);return e.moveX=t-n,e.moveZ=r-i,e.sprint=this.isHeld(`sprint`),e.jumpHeld=this.isHeld(`jump`),e.slideHeld=this.isHeld(`slide`),e.jumpPressed=this.jumpQueued,e.slidePressed=this.slideQueued,e.interactPressed=this.interactQueued,e.yaw=this.yaw,e.pitch=this.pitch,this.clearPresses(),e}isHeld(e){for(let t of this.heldKeys)if(sm[t]===e)return!0;return!1}onKeyDown=e=>{let t=sm[e.code];if(!this.enabled)t!==void 0&&this.heldKeys.add(e.code);else if(!lm.has(e.code)&&!e.metaKey&&e.preventDefault(),e.code===`Escape`)e.repeat||this.callbacks.onPause();else if(t!==void 0&&!this.heldKeys.has(e.code)){if(e.repeat)cm.has(t)&&this.heldKeys.add(e.code);else switch(this.heldKeys.add(e.code),t){case`jump`:this.jumpQueued=!0;break;case`slide`:this.slideQueued=!0,e.code!==`KeyC`&&this.callbacks.onCtrlSlide?.();break;case`interact`:this.interactQueued=!0;break;case`restart`:this.callbacks.onRestart()}}};onKeyUp=e=>{this.heldKeys.delete(e.code),this.enabled&&sm[e.code]!==void 0&&e.preventDefault()};onFocusLost=()=>{this.releaseAll()};onVisibilityChange=()=>{document.hidden&&this.releaseAll()};onWheel=e=>{this.enabled&&e.preventDefault()};onMouseMove=e=>{if(!this.enabled||document.pointerLockElement!==this.canvas)return;let t=e.movementX,n=e.movementY;if(!Number.isFinite(t)||!Number.isFinite(n))return;let r=this.awaitingFirstMove;if(this.awaitingFirstMove=!1,r&&(Math.abs(t)>om||Math.abs(n)>om))return;t=Math.min(am,Math.max(-5e3,t)),n=Math.min(am,Math.max(-5e3,n));let i=Bc*this.sensitivity;this.yaw-=t*i,this.pitch=Math.min(im,Math.max(-im,this.pitch-n*i)),(this.yaw>Math.PI*64||this.yaw<-Math.PI*64)&&(this.yaw%=Math.PI*2)};onContextMenu=e=>{this.enabled&&e.preventDefault()}},pm=10*Fc,mm=1.1,hm=.55,gm=1500,_m=Vc.slideMaxSpeed,vm={fov:52,side:25,height:15,back:27,lookAhead:70,screenFocusX:.7},ym=`[C] slides too - [CTRL] + [W] closes the browser tab`,bm=6;function xm(e){return e.includes(`[C]`)?e.replace(`[CTRL] or [C]`,`[C] or [CTRL]`):e.replace(`[CTRL]`,`[C]`)}var Sm=`The browser did not release the mouse yet. Wait a moment, then click again.`,Cm=`This browser cannot capture the mouse, which the game needs for looking around.`,wm=`system-message`;function Tm(e,t,n){Em();let r=document.createElement(`div`);r.id=wm,r.setAttribute(`role`,`alert`),r.style.cssText=`position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;background:rgba(244,246,248,0.82);font-family:Bahnschrift,"DIN Alternate","Helvetica Neue","Segoe UI",Arial,sans-serif;`;let i=document.createElement(`div`);i.style.cssText=`max-width:34rem;margin:1.5rem;padding:2rem 2.4rem;background:#ffffff;color:#14171c;border-left:0.4rem solid #e5231b;box-shadow:0 1.2rem 3.5rem rgba(18,42,78,0.25);`;let a=document.createElement(`h2`);a.textContent=e,a.style.cssText=`margin:0 0 0.7rem;font-size:1.5rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;`;let o=document.createElement(`p`);if(o.textContent=t,o.style.cssText=`margin:0;font-size:1rem;line-height:1.5;color:#2a2f36;`,i.append(a,o),n){let e=document.createElement(`button`);e.type=`button`,e.textContent=n.label,e.style.cssText=`margin-top:1.4rem;padding:0.7rem 1.6rem;border:0;background:#e5231b;color:#ffffff;cursor:pointer;font:600 0.95rem/1 inherit;letter-spacing:0.14em;text-transform:uppercase;`,e.addEventListener(`click`,n.run),i.append(e)}r.append(i),document.body.append(r)}function Em(){document.getElementById(wm)?.remove()}function Dm(e,t,n){return e<t?t:e>n?n:e}function Om(e){return{...e,position:{...e.position},prevPosition:{...e.prevPosition},velocity:{...e.velocity},wallNormal:{...e.wallNormal}}}function km(e,t,n){e.moveX=0,e.moveZ=0,e.sprint=!1,e.jumpHeld=!1,e.jumpPressed=!1,e.slideHeld=!1,e.slidePressed=!1,e.interactPressed=!1,e.yaw=t,e.pitch=n}var Am=class{debug;canvas;settings;state=new rm;layout;renderer;level;city;world;checkpoints;player;fpCamera;body;input;hud;menu;audio;menuCamera;menuCameraTarget=new G;frameRequest=0;lastFrameTime=null;accumulator=0;worldTime=0;stepInput=um();rayOrigin={x:0,y:0,z:0};rayDirection={x:0,y:0,z:0};currentHint=null;rawHint=null;ctrlTipShown=!1;ctrlTipLeft=0;restartQueued=!1;finishCoastLeft=0;finishScreenDelay=0;finishScreenShown=!1;pendingPlay=null;pendingPlaySince=0;lockRequestId=0;lockAnswersWithPromise=!1;contextLost=!1;disposed=!1;debugHeld=null;unsubscribers=[];constructor(e,t,n){this.canvas=e,this.settings=new yf,this.renderer=new tf(e),this.layout=tm(),this.level=new ap(this.layout,this.renderer.materials),this.renderer.scene.add(this.level.group),this.city=hp.forLayout(this.layout,this.renderer.materials),this.renderer.scene.add(this.city.group),this.world=new vp(this.layout.boxes),this.checkpoints=new Af(this.layout),this.player=new cd(this.world),this.fpCamera=new Il,this.body=new pu,this.renderer.scene.add(this.body.root),this.input=new fm(e,{onPause:()=>this.pause(),onRestart:()=>{this.restartQueued=!0},onCtrlSlide:()=>{this.ctrlTipShown||(this.ctrlTipShown=!0,this.ctrlTipLeft=bm)}}),this.hud=new df(t),this.audio=new vl,this.menu=new Df(n,this.settings,{onStart:()=>this.handleStart(),onResume:()=>this.requestPlay(`resume`),onRestartCheckpoint:()=>this.requestPlay(`checkpoint`),onRestartRun:()=>this.requestPlay(`start`),onQuitToMenu:()=>this.quitToMenu(),onUiSound:e=>{e===`click`&&this.audio.unlock(),this.audio.playUi(e)}}),this.menuCamera=new na(vm.fov,16/9,.5,3e3),this.applySettings(this.settings.get()),this.unsubscribers.push(this.settings.subscribe(e=>this.applySettings(e))),this.audio.setPaused(!0),this.listen(window,`resize`,this.onResize),this.listen(window,`blur`,this.onWindowBlur),this.listen(window,`beforeunload`,this.onBeforeUnload),this.listen(document,`visibilitychange`,this.onVisibilityChange),this.listen(document,`pointerlockchange`,this.onPointerLockChange),this.listen(document,`pointerlockerror`,this.onPointerLockError),this.listen(e,`webglcontextlost`,this.onContextLost),this.listen(e,`webglcontextrestored`,this.onContextRestored),this.onResize(),this.resetRun(),this.body.root.visible=!1,this.hud.setVisible(!1),this.menu.showMain(),this.updateMenuCamera(),this.body.root.visible=!0,this.renderer.precompile(this.menuCamera),this.body.root.visible=!1,this.debug=this.createDebugApi(),window.__rf={game:this,debug:this.debug},this.frameRequest=requestAnimationFrame(this.onFrame)}getFrameStats(){return this.renderer.getFrameStats()}dispose(){if(this.disposed)return;this.disposed=!0,cancelAnimationFrame(this.frameRequest);for(let e of this.unsubscribers)e();this.unsubscribers.length=0,this.pendingPlay=null,document.pointerLockElement===this.canvas&&document.exitPointerLock(),this.input.dispose(),this.menu.hide(),this.menu.dispose(),this.hud.setVisible(!1),this.audio.dispose(),this.body.dispose(),this.level.dispose(),this.city.dispose();let e=this.renderer.renderer;this.renderer.dispose(),e.forceContextLoss(),Em(),window.__rf?.game===this&&delete window.__rf}onFrame=e=>{if(this.disposed)return;this.frameRequest=requestAnimationFrame(this.onFrame);let t=this.lastFrameTime===null?0:(e-this.lastFrameTime)/1e3;this.lastFrameTime=e;let n=Dm(Number.isFinite(t)?t:0,0,pm);if(this.pendingPlay!==null&&performance.now()-this.pendingPlaySince>gm&&this.failPendingPlay(Sm),!this.contextLost)switch(this.state.phase){case`menu`:this.worldTime+=n,this.updateMenuCamera(),this.level.update(n,this.worldTime,this.menuCameraTarget),this.renderer.updateShadowFocus(this.menuCameraTarget),this.renderer.render(this.menuCamera,n);break;case`playing`:this.worldTime+=n,this.runSimulation(n),this.renderPlayerView(n,this.accumulator/Fc);break;case`paused`:this.renderer.render(this.fpCamera.camera,0);break;case`finished`:this.worldTime+=n,this.runFinishCoast(n),this.renderPlayerView(n,this.finishCoastLeft>0?this.accumulator/Fc:1),this.finishScreenShown||(this.finishScreenDelay-=n,this.finishScreenDelay<=0&&this.showFinishScreen())}};runSimulation(e){this.accumulator+=e;let t=0;for(;this.accumulator>=.008333333333333333&&t<10&&this.state.phase===`playing`;){let e=this.input.sample(this.stepInput);this.applyDebugInput(e),this.stepSimulation(e),this.accumulator-=Fc,t++}this.state.phase===`finished`&&this.runFinishCoast(0),this.accumulator>=.008333333333333333&&(this.accumulator%=Fc)}stepSimulation(e){let t=this.player.snapshot;this.restartQueued&&(this.restartQueued=!1,this.state.recordFall(),this.respawnAtCheckpoint(!0),km(e,this.input.yaw,this.input.pitch)),this.state.clock===`armed`&&dm(e)&&this.state.startClock(),this.player.step(Fc,e),this.state.tickStep(),this.dispatchPlayerEvents(!0);let n=this.checkpoints.update(t.position,t.height);n.fell?(this.state.recordFall(),this.respawnAtCheckpoint(!0)):(n.reached&&this.onCheckpointReached(n.reached),this.setLevelHint(n.hint),n.finished&&this.onFinish())}setLevelHint(e){e!==this.rawHint&&(this.rawHint=e,this.currentHint=e===null?null:xm(e))}dispatchPlayerEvents(e){let t=this.player.snapshot;for(let n of this.player.drainEvents())this.fpCamera.handleEvent(n,t),this.body.handleEvent(n,t),n.type===`vaultStart`&&this.plantVaultHand(),(e||n.type!==`respawn`)&&this.audio.handlePlayerEvent(n,t)}plantVaultHand(){let e=this.player.snapshot,t=e.prevPosition,n=e.velocity.x,r=e.velocity.z,i=Math.hypot(n,r);i>1e-6?(n/=i,r/=i):(n=-Math.sin(e.yaw),r=-Math.cos(e.yaw));let a=t.y+e.actionHeight;this.rayOrigin.x=t.x,this.rayOrigin.y=a-.05,this.rayOrigin.z=t.z,this.rayDirection.x=n,this.rayDirection.y=0,this.rayDirection.z=r;let o=this.world.raycast(this.rayOrigin,this.rayDirection,Vc.radius+Vc.vaultReach+.6);if(o===null)return;let s=o.collider,c=.06,l=o.point.x+n*.14+r*.18,u=o.point.z+r*.14-n*.18;this.rayOrigin.x=s.maxX-s.minX>2*c?Dm(l,s.minX+c,s.maxX-c):(s.minX+s.maxX)/2,this.rayOrigin.y=Math.abs(s.maxY-a)<.25?s.maxY:a,this.rayOrigin.z=s.maxZ-s.minZ>2*c?Dm(u,s.minZ+c,s.maxZ-c):(s.minZ+s.maxZ)/2,this.body.setVaultPlant(this.rayOrigin,n,r)}runFinishCoast(e){if(this.finishCoastLeft<=0)return;this.finishCoastLeft-=e,this.accumulator+=e;let t=this.player.snapshot,n=0;for(;this.accumulator>=.008333333333333333&&n<10;)km(this.stepInput,this.input.yaw,this.input.pitch),this.player.step(Fc,this.stepInput),this.dispatchPlayerEvents(!0),this.accumulator-=Fc,n++,t.position.y<this.checkpoints.killHeight&&(this.finishCoastLeft=0);this.accumulator>=.008333333333333333&&(this.accumulator%=Fc),this.finishCoastLeft<=0&&(this.accumulator=0)}renderPlayerView(e,t){let n=this.player.snapshot;this.state.phase===`playing`&&(n.yaw=this.input.yaw,n.pitch=this.input.pitch),this.ctrlTipLeft>0&&(this.ctrlTipLeft-=e),this.fpCamera.update(e,n,t),this.body.update(e,n,this.fpCamera.camera),this.audio.update(e,n);let r=this.fpCamera.camera;this.level.update(e,this.worldTime,r.position),this.renderer.updateShadowFocus(r.position),this.updateHud(),this.renderer.render(r,e)}updateHud(){let e=this.player.snapshot,t=this.state.phase===`playing`;this.hud.setTimer(this.state.lastResult?.timeMs??this.state.timeMs),this.hud.setSpeed(e.speed,_m),this.hud.setProgress(this.checkpoints.activeIndex,this.layout.checkpoints.length),this.hud.setHint(t?this.ctrlTipLeft>0?ym:this.currentHint:null),this.hud.setActionPrompt(t&&e.canVault?this.interactPromptText():null)}interactPromptText(){let e=this.player.snapshot;this.rayOrigin.x=e.position.x,this.rayOrigin.y=e.position.y+Vc.vaultMaxHeight+.1,this.rayOrigin.z=e.position.z,this.rayDirection.x=-Math.sin(e.yaw),this.rayDirection.y=0,this.rayDirection.z=-Math.cos(e.yaw);let t=Vc.radius+Vc.vaultReach+.3;return this.world.raycast(this.rayOrigin,this.rayDirection,t)?`[E] Climb`:`[E] Vault`}updateMenuCamera(){let e=this.layout.checkpoints[0].spawn.position,t=this.worldTime,n=Math.sin(t*.085),r=Math.sin(t*.052+1.3);this.menuCamera.position.set(e[0]-vm.side+n*8,e[1]+vm.height+r*2.5,e[2]+vm.back-r*5),this.menuCameraTarget.set(e[0]+5-n*4,e[1]-3,e[2]-vm.lookAhead),this.menuCamera.lookAt(this.menuCameraTarget)}handleStart(){this.requestPlay(`start`)}requestPlay(e){this.disposed||this.contextLost||(this.audio.unlock(),this.pendingPlay=e,this.pendingPlaySince=performance.now(),document.pointerLockElement===this.canvas?this.completePendingPlay():typeof this.canvas.requestPointerLock==`function`?this.requestPointerLock(!0):this.failPendingPlay(Cm))}requestPointerLock(e){let t=++this.lockRequestId,n;try{n=e?this.canvas.requestPointerLock({unadjustedMovement:!0}):this.canvas.requestPointerLock()}catch{this.failPendingPlay(Sm);return}n instanceof Promise&&(this.lockAnswersWithPromise=!0,n.catch(n=>{this.disposed||t!==this.lockRequestId||this.pendingPlay===null||(e&&n instanceof DOMException&&n.name===`NotSupportedError`?this.requestPointerLock(!1):this.failPendingPlay(Sm))}))}failPendingPlay(e){this.pendingPlay!==null&&(this.pendingPlay=null,this.menu.setNotice(e))}completePendingPlay(){let e=this.pendingPlay;e!==null&&(this.pendingPlay=null,e===`start`?(this.resetRun(),this.hud.flash(`respawn`)):e===`checkpoint`&&(this.state.recordFall(),this.respawnAtCheckpoint(!1)),this.state.setPhase(`playing`)&&(this.menu.hide(),this.hud.setVisible(!0),this.body.root.visible=!0,this.input.setEnabled(!0),this.audio.setPaused(!1),this.lastFrameTime=null))}resetRun(){this.state.resetRun(),this.checkpoints.reset(),this.level.setActiveCheckpoint(this.checkpoints.activeIndex),this.restartQueued=!1,this.finishCoastLeft=0,this.finishScreenDelay=0,this.finishScreenShown=!1,this.placePlayer(this.checkpoints.respawnPoint,0,!1),this.ctrlTipLeft=0,this.hud.clearTransient(),this.updateHud()}placePlayer(e,t,n){let r=this.player.snapshot;this.player.respawn(e),this.input.setLook(e.yaw,t),this.input.clearPresses(),r.yaw=this.input.yaw,r.pitch=this.input.pitch,this.dispatchPlayerEvents(n),this.fpCamera.reset(r),this.body.reset(r),this.setLevelHint(null)}respawnAtCheckpoint(e){this.placePlayer(this.checkpoints.respawnPoint,0,e),e&&(this.hud.flash(`respawn`),this.audio.playRespawn())}onCheckpointReached(e){let t=this.state.recordSplit(e.index);this.level.setActiveCheckpoint(e.index),this.hud.setProgress(e.index,this.layout.checkpoints.length),this.hud.showCheckpoint(e.label,t),this.audio.playCheckpoint()}onFinish(){this.state.completeRun(),this.state.setPhase(`finished`)&&(this.input.setEnabled(!1),this.debugHeld=null,this.hud.setHint(null),this.hud.setActionPrompt(null),this.hud.flash(`finish`),this.audio.playFinish(),this.audio.setPaused(!0),this.finishCoastLeft=mm,this.finishScreenDelay=hm,this.finishScreenShown=!1,document.pointerLockElement===this.canvas&&document.exitPointerLock())}showFinishScreen(){this.finishScreenShown=!0;let e=this.state.lastResult;e!==null&&(this.hud.setVisible(!1),this.menu.showFinish(e))}pause(e=null){this.state.phase===`playing`&&(this.state.setPhase(`paused`),this.input.setEnabled(!1),this.debugHeld=null,this.audio.setPaused(!0),this.hud.setVisible(!1),this.menu.showPause(),e!==null&&this.menu.setNotice(e),document.pointerLockElement===this.canvas&&document.exitPointerLock())}quitToMenu(){this.pendingPlay=null,this.state.setPhase(`menu`)&&(this.input.setEnabled(!1),this.debugHeld=null,this.audio.setPaused(!0),this.hud.setVisible(!1),this.body.root.visible=!1,this.resetRun(),this.menu.showMain(),document.pointerLockElement===this.canvas&&document.exitPointerLock())}applySettings(e){this.input.setSensitivity(e.sensitivity),this.fpCamera.setReduceMotion(e.reduceMotion),this.body.setReduceMotion(e.reduceMotion),this.audio.setVolume(e.volume),this.renderer.bloomActive!==e.bloom&&this.renderer.setBloom(e.bloom)}listen(e,t,n){e.addEventListener(t,n),this.unsubscribers.push(()=>e.removeEventListener(t,n))}onResize=()=>{let e=Math.max(1,window.innerWidth),t=Math.max(1,window.innerHeight);this.renderer.resize(e,t),this.fpCamera.setAspect(e/t),this.menuCamera.aspect=e/t,this.menuCamera.setViewOffset(e,t,(.5-vm.screenFocusX)*e,0,e,t)};onWindowBlur=()=>{this.pause()};onVisibilityChange=()=>{document.hidden&&this.pause(),this.lastFrameTime=null};onPointerLockChange=()=>{document.pointerLockElement===this.canvas?this.pendingPlay===null?this.state.phase!==`playing`&&document.exitPointerLock():this.completePendingPlay():this.state.phase===`playing`&&this.pause()};onPointerLockError=()=>{this.lockAnswersWithPromise||this.failPendingPlay(Sm)};onBeforeUnload=e=>{this.state.runInProgress&&(e.preventDefault(),e.returnValue=``)};onContextLost=e=>{e.preventDefault(),this.contextLost=!0,this.pendingPlay=null,this.pause(),Tm(`Graphics paused`,`The browser took the graphics context away (this can happen after the computer sleeps or the graphics driver restarts). Waiting for it to come back...`)};onContextRestored=()=>{Tm(`Graphics restored`,`The graphics context is back, but the scene has to be rebuilt. Your best time is saved.`,{label:`Reload`,run:()=>window.location.reload()})};applyDebugInput(e){let t=this.debugHeld;t!==null&&(Object.assign(e,t),(t.yaw!==void 0||t.pitch!==void 0)&&this.input.setLook(e.yaw,e.pitch),t.jumpPressed=!1,t.slidePressed=!1,t.interactPressed=!1)}debugState(){return{phase:this.state.phase,timeMs:this.state.lastResult?.timeMs??this.state.timeMs,checkpoint:this.checkpoints.activeIndex,finished:this.checkpoints.finished,falls:this.state.falls,player:Om(this.player.snapshot)}}createDebugApi(){return{start:()=>this.handleStart(),phase:()=>this.state.phase,state:()=>this.debugState(),teleport:(e,t,n,r,i=0)=>{this.placePlayer({position:[e,t,n],yaw:r},i,!1),this.accumulator=0},teleportCheckpoint:e=>{let t=[...this.layout.checkpoints].sort((e,t)=>e.index-t.index);if(!t.some(t=>t.index===e))throw Error(`No checkpoint ${e}`);this.checkpoints.reset();for(let n of t){if(n.index===0||n.index>e)continue;let{min:t,max:r}=n.trigger;this.checkpoints.update({x:(t[0]+r[0])/2,y:t[1]+.6,z:(t[2]+r[2])/2},Vc.standHeight)}this.level.setActiveCheckpoint(this.checkpoints.activeIndex),this.placePlayer(this.checkpoints.respawnPoint,0,!1),this.accumulator=0,this.updateHud()},simulate:(e,t={})=>{let n=Math.max(0,Math.round(e/Fc)),r=um();for(let e=0;e<n&&this.state.phase===`playing`;e++)km(r,this.input.yaw,this.input.pitch),Object.assign(r,t),e>0&&(r.jumpPressed=!1,r.slidePressed=!1,r.interactPressed=!1),this.input.setLook(r.yaw,r.pitch),this.stepSimulation(r);return this.debugState()},setInput:e=>{this.debugHeld=e===null?null:{...e}},render:()=>{this.contextLost||this.disposed||(this.state.phase===`menu`?(this.updateMenuCamera(),this.renderer.updateShadowFocus(this.menuCameraTarget),this.renderer.render(this.menuCamera,0)):this.renderPlayerView(0,1))}}}};function jm(){try{let e=document.createElement(`canvas`);return typeof WebGL2RenderingContext<`u`&&e.getContext(`webgl2`)!==null}catch{return!1}}function Mm(e){let t=document.getElementById(e);if(t===null)throw Error(`index.html is missing #${e}`);return t}function Nm(){let e=Mm(`menu`);if(!jm())return e.textContent=` `,Tm(`WebGL 2 is not available`,`ROOFTOP FLOW needs WebGL 2 to draw its city. Please use a current version of Chrome, Edge or Firefox and make sure hardware acceleration is switched on in the browser settings.`),null;try{return new Am(Mm(`game`),Mm(`hud`),e)}catch(t){return console.error(t),e.textContent=` `,Tm(`The game could not start`,`Something went wrong while setting up the graphics. Reloading the page usually helps; if it does not, try another browser or update your graphics driver.`,{label:`Reload`,run:()=>window.location.reload()}),null}}Nm();