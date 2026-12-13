(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const r of i)if(r.type==="childList")for(const a of r.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&n(a)}).observe(document,{childList:!0,subtree:!0});function e(i){const r={};return i.integrity&&(r.integrity=i.integrity),i.referrerPolicy&&(r.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?r.credentials="include":i.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(i){if(i.ep)return;i.ep=!0;const r=e(i);fetch(i.href,r)}})();const No="187",hu=0,dl=1,uu=2,Ps=1,du=2,Rs=3,Ai=0,qe=1,En=2,es=0,Ls=1,Ga=2,fl=3,pl=4,fu=5,ji=100,pu=101,mu=102,gu=103,_u=104,xu=200,vu=201,Mu=202,Su=203,eh=204,nh=205,yu=206,Eu=207,bu=208,wu=209,Tu=210,Au=211,Ru=212,Cu=213,Pu=214,Ha=0,Va=1,Wa=2,Us=3,Xa=4,Ya=5,qa=6,Ka=7,Uo=0,Lu=1,Du=2,Hn=0,ih=1,sh=2,rh=3,ah=4,oh=5,lh=6,Fo=7,ch=300,is=301,Fs=302,ta=303,ea=304,Ri=1e3,zn=1001,Za=1002,Ne=1003,Iu=1004,Ks=1005,Ye=1006,na=1007,kn=1008,tn=1009,hh=1010,uh=1011,Os=1012,Oo=1013,An=1014,mn=1015,Rn=1016,Bo=1017,zo=1018,ss=1020,dh=35902,fh=35899,ph=1021,mh=1022,bn=1023,hi=1026,oi=1027,ko=1028,Go=1029,Ci=1030,Ho=1031,Vo=1033,Pr=33776,Lr=33777,Dr=33778,Ir=33779,$a=35840,Ja=35841,Qa=35842,ja=35843,to=36196,eo=37492,no=37496,io=37488,so=37489,zr=37490,ro=37491,ao=37808,oo=37809,lo=37810,co=37811,ho=37812,uo=37813,fo=37814,po=37815,mo=37816,go=37817,_o=37818,xo=37819,vo=37820,Mo=37821,So=36492,yo=36494,Eo=36495,bo=36283,wo=36284,kr=36285,To=36286,Nu=3200,Gr=0,Uu=1,Bn="",Xe="srgb",Hr="srgb-linear",Vr="linear",ue="srgb",ia=7680,Fu=519,Ou=512,Bu=513,zu=514,gh=515,ku=516,Gu=517,_h=518,xh=519,Ao=35044,ml="300 es",gn=2e3,Bs=2001;function Hu(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function Wr(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function Vu(){const s=Wr("canvas");return s.style.display="block",s}const gl={};function _l(...s){const t="THREE."+s.shift();console.log(t,...s)}function vh(s){const t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){const e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Vt(...s){s=vh(s);const t="THREE."+s.shift();{const e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function ce(...s){s=vh(s);const t="THREE."+s.shift();{const e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function Nr(...s){const t=s.join(" ");t in gl||(gl[t]=!0,Vt(...s))}function Wu(s,t,e){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(t,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}const Xu={[Ha]:Ha,[Wa]:qa,[Xa]:Xa,[Us]:Ya,[Va]:Va,[qa]:Wa,[Ka]:Ka,[Ya]:Us};class Pi{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){const n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){const n=this._listeners;if(n===void 0)return;const i=n[t];if(i!==void 0){const r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){const e=this._listeners;if(e===void 0)return;const n=e[t.type];if(n!==void 0){t.target=this;const i=n.slice(0);for(let r=0,a=i.length;r<a;r++)i[r].call(this,t);t.target=null}}}const ze=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Ur=Math.PI/180,Ro=180/Math.PI;function Hs(){const s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(ze[s&255]+ze[s>>8&255]+ze[s>>16&255]+ze[s>>24&255]+"-"+ze[t&255]+ze[t>>8&255]+"-"+ze[t>>16&15|64]+ze[t>>24&255]+"-"+ze[e&63|128]+ze[e>>8&255]+"-"+ze[e>>16&255]+ze[e>>24&255]+ze[n&255]+ze[n>>8&255]+ze[n>>16&255]+ze[n>>24&255]).toLowerCase()}function ne(s,t,e){return Math.max(t,Math.min(e,s))}function Yu(s,t){return(s%t+t)%t}function Fr(s,t,e){return(1-e)*s+e*t}function qu(s,t,e){return s<=t?0:s>=e?1:(s=(s-t)/(e-t),s*s*(3-2*s))}function Ku(s){return s*Ur}function Zu(s){return Math.pow(2,Math.floor(Math.log(s)/Math.LN2))}function Wo(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function $u(s,t){if(t.constructor===Float32Array)return s;const e=Wo(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function Ju(s,t){if(t.constructor===Float32Array)return s;const e=Wo(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}const Qu={clamp:ne,lerp:Fr,smoothstep:qu,degToRad:Ku};class se{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(ne(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(ne(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){const n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*i+t.x,this.y=r*i+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class os{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,a,o){let l=n[i+0],c=n[i+1],h=n[i+2],d=n[i+3],u=r[a+0],m=r[a+1],g=r[a+2],x=r[a+3];if(d!==x||l!==u||c!==m||h!==g){let p=l*u+c*m+h*g+d*x;p<0&&(u=-u,m=-m,g=-g,x=-x,p=-p);let f=1-o;if(p<.9995){const M=Math.acos(p),b=Math.sin(M);f=Math.sin(f*M)/b,o=Math.sin(o*M)/b,l=l*f+u*o,c=c*f+m*o,h=h*f+g*o,d=d*f+x*o}else{l=l*f+u*o,c=c*f+m*o,h=h*f+g*o,d=d*f+x*o;const M=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=M,c*=M,h*=M,d*=M}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=d}static multiplyQuaternionsFlat(t,e,n,i,r,a){const o=n[i],l=n[i+1],c=n[i+2],h=n[i+3],d=r[a],u=r[a+1],m=r[a+2],g=r[a+3];return t[e]=o*g+h*d+l*m-c*u,t[e+1]=l*g+h*u+c*d-o*m,t[e+2]=c*g+h*m+o*u-l*d,t[e+3]=h*g-o*d-l*u-c*m,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){const n=t._x,i=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(n/2),h=o(i/2),d=o(r/2),u=l(n/2),m=l(i/2),g=l(r/2);switch(a){case"XYZ":this._x=u*h*d+c*m*g,this._y=c*m*d-u*h*g,this._z=c*h*g+u*m*d,this._w=c*h*d-u*m*g;break;case"YXZ":this._x=u*h*d+c*m*g,this._y=c*m*d-u*h*g,this._z=c*h*g-u*m*d,this._w=c*h*d+u*m*g;break;case"ZXY":this._x=u*h*d-c*m*g,this._y=c*m*d+u*h*g,this._z=c*h*g+u*m*d,this._w=c*h*d-u*m*g;break;case"ZYX":this._x=u*h*d-c*m*g,this._y=c*m*d+u*h*g,this._z=c*h*g-u*m*d,this._w=c*h*d+u*m*g;break;case"YZX":this._x=u*h*d+c*m*g,this._y=c*m*d+u*h*g,this._z=c*h*g-u*m*d,this._w=c*h*d-u*m*g;break;case"XZY":this._x=u*h*d-c*m*g,this._y=c*m*d-u*h*g,this._z=c*h*g+u*m*d,this._w=c*h*d+u*m*g;break;default:Vt("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){const n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){const e=t.elements,n=e[0],i=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],h=e[6],d=e[10],u=n+o+d;if(u>0){const m=.5/Math.sqrt(u+1);this._w=.25/m,this._x=(h-l)*m,this._y=(r-c)*m,this._z=(a-i)*m}else if(n>o&&n>d){const m=2*Math.sqrt(1+n-o-d);this._w=(h-l)/m,this._x=.25*m,this._y=(i+a)/m,this._z=(r+c)/m}else if(o>d){const m=2*Math.sqrt(1+o-n-d);this._w=(r-c)/m,this._x=(i+a)/m,this._y=.25*m,this._z=(l+h)/m}else{const m=2*Math.sqrt(1+d-n-o);this._w=(a-i)/m,this._x=(r+c)/m,this._y=(l+h)/m,this._z=.25*m}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ne(this.dot(t),-1,1)))}rotateTowards(t,e){const n=this.angleTo(t);if(n===0)return this;const i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){const n=t._x,i=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+a*o+i*c-r*l,this._y=i*h+a*l+r*o-n*c,this._z=r*h+a*c+n*l-i*o,this._w=a*h-n*o-i*l-r*c,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,a=t._w,o=this.dot(t);o<0&&(n=-n,i=-i,r=-r,a=-a,o=-o);let l=1-e;if(o<.9995){const c=Math.acos(o),h=Math.sin(c);l=Math.sin(l*c)/h,e=Math.sin(e*c)/h,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){const t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class O{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(xl.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(xl.setFromAxisAngle(t,e))}applyMatrix3(t){const e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const e=this.x,n=this.y,i=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*a,this}applyQuaternion(t){const e=this.x,n=this.y,i=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*i-o*n),h=2*(o*e-r*i),d=2*(r*n-a*e);return this.x=e+l*c+a*d-o*h,this.y=n+l*h+o*c-r*d,this.z=i+l*d+r*h-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this.z=ne(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this.z=ne(this.z,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(ne(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){const n=t.x,i=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=i*l-r*o,this.y=r*a-n*l,this.z=n*o-i*a,this}projectOnVector(t){const e=t.lengthSq();if(e===0)return this.set(0,0,0);const n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return sa.copy(this).projectOnVector(t),this.sub(sa)}reflect(t){return this.sub(sa.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(ne(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){const i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){const e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const sa=new O,xl=new os;class qt{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,o,l,c)}set(t,e,n,i,r,a,o,l,c){const h=this.elements;return h[0]=t,h[1]=i,h[2]=o,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,i=e.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],h=n[4],d=n[7],u=n[2],m=n[5],g=n[8],x=i[0],p=i[3],f=i[6],M=i[1],b=i[4],E=i[7],w=i[2],A=i[5],_=i[8];return r[0]=a*x+o*M+l*w,r[3]=a*p+o*b+l*A,r[6]=a*f+o*E+l*_,r[1]=c*x+h*M+d*w,r[4]=c*p+h*b+d*A,r[7]=c*f+h*E+d*_,r[2]=u*x+m*M+g*w,r[5]=u*p+m*b+g*A,r[8]=u*f+m*E+g*_,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8];return e*a*h-e*o*c-n*r*h+n*o*l+i*r*c-i*a*l}invert(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],d=h*a-o*c,u=o*l-h*r,m=c*r-a*l,g=e*d+n*u+i*m;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);const x=1/g;return t[0]=d*x,t[1]=(i*c-h*n)*x,t[2]=(o*n-i*a)*x,t[3]=u*x,t[4]=(h*e-i*l)*x,t[5]=(i*r-o*e)*x,t[6]=m*x,t[7]=(n*l-c*e)*x,t[8]=(a*e-n*r)*x,this}transpose(){let t;const e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,a,o){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+t,-i*c,i*l,-i*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return Nr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(ra.makeScale(t,e)),this}rotate(t){return Nr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(ra.makeRotation(-t)),this}translate(t,e){return Nr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(ra.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){const e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const ra=new qt,vl=new qt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ml=new qt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function ju(){const s={enabled:!0,workingColorSpace:Hr,spaces:{},convert:function(i,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===ue&&(i.r=Vn(i.r),i.g=Vn(i.g),i.b=Vn(i.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===ue&&(i.r=ns(i.r),i.g=ns(i.g),i.b=ns(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Bn?Vr:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,a){return i.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Hr]:{primaries:t,whitePoint:n,transfer:Vr,toXYZ:vl,fromXYZ:Ml,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Xe},outputColorSpaceConfig:{drawingBufferColorSpace:Xe}},[Xe]:{primaries:t,whitePoint:n,transfer:ue,toXYZ:vl,fromXYZ:Ml,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Xe}}}),s}const ie=ju();function Vn(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function ns(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}let Di;class td{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Di===void 0&&(Di=Wr("canvas")),Di.width=t.width,Di.height=t.height;const i=Di.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Di}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const e=Wr("canvas");e.width=t.width,e.height=t.height;const n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);const i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let a=0;a<r.length;a++)r[a]=Vn(r[a]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){const e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Vn(e[n]/255)*255):e[n]=Vn(e[n]);return{data:e,width:t.width,height:t.height}}else return Vt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let ed=0;class Xo{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:ed++}),this.uuid=Hs(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){const e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let a=0,o=i.length;a<o;a++)i[a].isDataTexture?r.push(aa(i[a].image)):r.push(aa(i[a]))}else r=aa(i);n.url=r}return e||(t.images[this.uuid]=n),n}}function aa(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?td.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Vt("Texture: Unable to serialize Texture."),{})}let nd=0;const oa=new O;class He extends Pi{constructor(t=He.DEFAULT_IMAGE,e=He.DEFAULT_MAPPING,n=zn,i=zn,r=Ye,a=kn,o=bn,l=tn,c=He.DEFAULT_ANISOTROPY,h=Bn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:nd++}),this.uuid=Hs(),this.name="",this.source=new Xo(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new se(0,0),this.repeat=new se(1,1),this.center=new se(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new qt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(oa).x}get height(){return this.source.getSize(oa).y}get depth(){return this.source.getSize(oa).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(const e in t){const n=t[e];if(n===void 0){Vt(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}const i=this[e];if(i===void 0){Vt(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==ch)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Ri:t.x=t.x-Math.floor(t.x);break;case zn:t.x=t.x<0?0:1;break;case Za:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Ri:t.y=t.y-Math.floor(t.y);break;case zn:t.y=t.y<0?0:1;break;case Za:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}He.DEFAULT_IMAGE=null;He.DEFAULT_MAPPING=ch;He.DEFAULT_ANISOTROPY=1;class Me{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const e=this.x,n=this.y,i=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*i+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*i+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*i+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*i+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r;const l=t.elements,c=l[0],h=l[4],d=l[8],u=l[1],m=l[5],g=l[9],x=l[2],p=l[6],f=l[10];if(Math.abs(h-u)<.01&&Math.abs(d-x)<.01&&Math.abs(g-p)<.01){if(Math.abs(h+u)<.1&&Math.abs(d+x)<.1&&Math.abs(g+p)<.1&&Math.abs(c+m+f-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;const b=(c+1)/2,E=(m+1)/2,w=(f+1)/2,A=(h+u)/4,_=(d+x)/4,y=(g+p)/4;return b>E&&b>w?b<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(b),i=A/n,r=_/n):E>w?E<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(E),n=A/i,r=y/i):w<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(w),n=_/r,i=y/r),this.set(n,i,r,e),this}let M=Math.sqrt((p-g)*(p-g)+(d-x)*(d-x)+(u-h)*(u-h));return Math.abs(M)<.001&&(M=1),this.x=(p-g)/M,this.y=(d-x)/M,this.z=(u-h)/M,this.w=Math.acos((c+m+f-1)/2),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this.z=ne(this.z,t.z,e.z),this.w=ne(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this.z=ne(this.z,t,e),this.w=ne(this.w,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(ne(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class id extends Pi{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Ye,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new Me(0,0,t,e),this.scissorTest=!1,this.viewport=new Me(0,0,t,e),this.textures=[];const i=n.count;for(let r=0;r<i;r++)this.textures[r]=new He({width:t,height:e,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(t={}){const e={minFilter:Ye,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=t,this.textures[i].image.height=e,this.textures[i].image.depth=n,this.textures[i].isData3DTexture!==!0&&(this.textures[i].isArrayTexture=this.textures[i].image.depth>1);this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;const i=Object.assign({},t.textures[e].image);this.textures[e].source=new Xo(i)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){const e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class wn extends id{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}}class Mh extends He{constructor(t=null,e=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=Ne,this.minFilter=Ne,this.wrapR=zn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class sd extends He{constructor(t=null,e=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=Ne,this.minFilter=Ne,this.wrapR=zn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}}class me{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,r,a,o,l,c,h,d,u,m,g,x,p){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,o,l,c,h,d,u,m,g,x,p)}set(t,e,n,i,r,a,o,l,c,h,d,u,m,g,x,p){const f=this.elements;return f[0]=t,f[4]=e,f[8]=n,f[12]=i,f[1]=r,f[5]=a,f[9]=o,f[13]=l,f[2]=c,f[6]=h,f[10]=d,f[14]=u,f[3]=m,f[7]=g,f[11]=x,f[15]=p,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new me().fromArray(this.elements)}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){const e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){const e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();const e=this.elements,n=t.elements,i=1/Ii.setFromMatrixColumn(t,0).length(),r=1/Ii.setFromMatrixColumn(t,1).length(),a=1/Ii.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){const e=this.elements,n=t.x,i=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(r),d=Math.sin(r);if(t.order==="XYZ"){const u=a*h,m=a*d,g=o*h,x=o*d;e[0]=l*h,e[4]=-l*d,e[8]=c,e[1]=m+g*c,e[5]=u-x*c,e[9]=-o*l,e[2]=x-u*c,e[6]=g+m*c,e[10]=a*l}else if(t.order==="YXZ"){const u=l*h,m=l*d,g=c*h,x=c*d;e[0]=u+x*o,e[4]=g*o-m,e[8]=a*c,e[1]=a*d,e[5]=a*h,e[9]=-o,e[2]=m*o-g,e[6]=x+u*o,e[10]=a*l}else if(t.order==="ZXY"){const u=l*h,m=l*d,g=c*h,x=c*d;e[0]=u-x*o,e[4]=-a*d,e[8]=g+m*o,e[1]=m+g*o,e[5]=a*h,e[9]=x-u*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){const u=a*h,m=a*d,g=o*h,x=o*d;e[0]=l*h,e[4]=g*c-m,e[8]=u*c+x,e[1]=l*d,e[5]=x*c+u,e[9]=m*c-g,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){const u=a*l,m=a*c,g=o*l,x=o*c;e[0]=l*h,e[4]=x-u*d,e[8]=g*d+m,e[1]=d,e[5]=a*h,e[9]=-o*h,e[2]=-c*h,e[6]=m*d+g,e[10]=u-x*d}else if(t.order==="XZY"){const u=a*l,m=a*c,g=o*l,x=o*c;e[0]=l*h,e[4]=-d,e[8]=c*h,e[1]=u*d+x,e[5]=a*h,e[9]=m*d-g,e[2]=g*d-m,e[6]=o*h,e[10]=x*d+u}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(rd,t,ad)}lookAt(t,e,n){const i=this.elements;return Ze.subVectors(t,e),Ze.lengthSq()===0&&(Ze.z=1),Ze.normalize(),Zn.crossVectors(n,Ze),Zn.lengthSq()===0&&(Math.abs(n.z)===1?Ze.x+=1e-4:Ze.z+=1e-4,Ze.normalize(),Zn.crossVectors(n,Ze)),Zn.normalize(),Zs.crossVectors(Ze,Zn),i[0]=Zn.x,i[4]=Zs.x,i[8]=Ze.x,i[1]=Zn.y,i[5]=Zs.y,i[9]=Ze.y,i[2]=Zn.z,i[6]=Zs.z,i[10]=Ze.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,i=e.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],h=n[1],d=n[5],u=n[9],m=n[13],g=n[2],x=n[6],p=n[10],f=n[14],M=n[3],b=n[7],E=n[11],w=n[15],A=i[0],_=i[4],y=i[8],N=i[12],R=i[1],L=i[5],U=i[9],G=i[13],D=i[2],H=i[6],Y=i[10],F=i[14],tt=i[3],V=i[7],j=i[11],et=i[15];return r[0]=a*A+o*R+l*D+c*tt,r[4]=a*_+o*L+l*H+c*V,r[8]=a*y+o*U+l*Y+c*j,r[12]=a*N+o*G+l*F+c*et,r[1]=h*A+d*R+u*D+m*tt,r[5]=h*_+d*L+u*H+m*V,r[9]=h*y+d*U+u*Y+m*j,r[13]=h*N+d*G+u*F+m*et,r[2]=g*A+x*R+p*D+f*tt,r[6]=g*_+x*L+p*H+f*V,r[10]=g*y+x*U+p*Y+f*j,r[14]=g*N+x*G+p*F+f*et,r[3]=M*A+b*R+E*D+w*tt,r[7]=M*_+b*L+E*H+w*V,r[11]=M*y+b*U+E*Y+w*j,r[15]=M*N+b*G+E*F+w*et,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],h=t[2],d=t[6],u=t[10],m=t[14],g=t[3],x=t[7],p=t[11],f=t[15],M=l*m-c*u,b=o*m-c*d,E=o*u-l*d,w=a*m-c*h,A=a*u-l*h,_=a*d-o*h;return e*(x*M-p*b+f*E)-n*(g*M-p*w+f*A)+i*(g*b-x*w+f*_)-r*(g*E-x*A+p*_)}determinantAffine(){const t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],a=t[5],o=t[9],l=t[2],c=t[6],h=t[10];return e*(a*h-o*c)-n*(r*h-o*l)+i*(r*c-a*l)}transpose(){const t=this.elements;let e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){const i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){const t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],d=t[9],u=t[10],m=t[11],g=t[12],x=t[13],p=t[14],f=t[15],M=e*o-n*a,b=e*l-i*a,E=e*c-r*a,w=n*l-i*o,A=n*c-r*o,_=i*c-r*l,y=h*x-d*g,N=h*p-u*g,R=h*f-m*g,L=d*p-u*x,U=d*f-m*x,G=u*f-m*p,D=M*G-b*U+E*L+w*R-A*N+_*y;if(D===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const H=1/D;return t[0]=(o*G-l*U+c*L)*H,t[1]=(i*U-n*G-r*L)*H,t[2]=(x*_-p*A+f*w)*H,t[3]=(u*A-d*_-m*w)*H,t[4]=(l*R-a*G-c*N)*H,t[5]=(e*G-i*R+r*N)*H,t[6]=(p*E-g*_-f*b)*H,t[7]=(h*_-u*E+m*b)*H,t[8]=(a*U-o*R+c*y)*H,t[9]=(n*R-e*U-r*y)*H,t[10]=(g*A-x*E+f*M)*H,t[11]=(d*E-h*A-m*M)*H,t[12]=(o*N-a*L-l*y)*H,t[13]=(e*L-n*N+i*y)*H,t[14]=(x*b-g*w-p*M)*H,t[15]=(h*w-d*b+u*M)*H,this}scale(t){const e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){const e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){const n=Math.cos(e),i=Math.sin(e),r=1-n,a=t.x,o=t.y,l=t.z,c=r*a,h=r*o;return this.set(c*a+n,c*o-i*l,c*l+i*o,0,c*o+i*l,h*o+n,h*l-i*a,0,c*l-i*o,h*l+i*a,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,a){return this.set(1,n,r,0,t,1,a,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){const i=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,h=a+a,d=o+o,u=r*c,m=r*h,g=r*d,x=a*h,p=a*d,f=o*d,M=l*c,b=l*h,E=l*d,w=n.x,A=n.y,_=n.z;return i[0]=(1-(x+f))*w,i[1]=(m+E)*w,i[2]=(g-b)*w,i[3]=0,i[4]=(m-E)*A,i[5]=(1-(u+f))*A,i[6]=(p+M)*A,i[7]=0,i[8]=(g+b)*_,i[9]=(p-M)*_,i[10]=(1-(u+x))*_,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){const i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];const r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let a=Ii.set(i[0],i[1],i[2]).length();const o=Ii.set(i[4],i[5],i[6]).length(),l=Ii.set(i[8],i[9],i[10]).length();r<0&&(a=-a),ln.copy(this);const c=1/a,h=1/o,d=1/l;return ln.elements[0]*=c,ln.elements[1]*=c,ln.elements[2]*=c,ln.elements[4]*=h,ln.elements[5]*=h,ln.elements[6]*=h,ln.elements[8]*=d,ln.elements[9]*=d,ln.elements[10]*=d,e.setFromRotationMatrix(ln),n.x=a,n.y=o,n.z=l,this}makePerspective(t,e,n,i,r,a,o=gn,l=!1){const c=this.elements,h=2*r/(e-t),d=2*r/(n-i),u=(e+t)/(e-t),m=(n+i)/(n-i);let g,x;if(l)g=r/(a-r),x=a*r/(a-r);else if(o===gn)g=-(a+r)/(a-r),x=-2*a*r/(a-r);else if(o===Bs)g=-a/(a-r),x=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=u,c[12]=0,c[1]=0,c[5]=d,c[9]=m,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=x,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,i,r,a,o=gn,l=!1){const c=this.elements,h=2/(e-t),d=2/(n-i),u=-(e+t)/(e-t),m=-(n+i)/(n-i);let g,x;if(l)g=1/(a-r),x=a/(a-r);else if(o===gn)g=-2/(a-r),x=-(a+r)/(a-r);else if(o===Bs)g=-1/(a-r),x=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=0,c[12]=u,c[1]=0,c[5]=d,c[9]=0,c[13]=m,c[2]=0,c[6]=0,c[10]=g,c[14]=x,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}}const Ii=new O,ln=new me,rd=new O(0,0,0),ad=new O(1,1,1),Zn=new O,Zs=new O,Ze=new O,Sl=new me,yl=new os;class Wn{constructor(t=0,e=0,n=0,i=Wn.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){const i=t.elements,r=i[0],a=i[4],o=i[8],l=i[1],c=i[5],h=i[9],d=i[2],u=i[6],m=i[10];switch(e){case"XYZ":this._y=Math.asin(ne(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,m),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(u,c),this._z=0);break;case"YXZ":this._x=Math.asin(-ne(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,m),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(ne(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,m),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-ne(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,m),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(ne(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(o,m));break;case"XZY":this._z=Math.asin(-ne(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(u,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,m),this._y=0);break;default:Vt("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Sl.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Sl,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return yl.setFromEuler(this),this.setFromQuaternion(yl,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Wn.DEFAULT_ORDER="XYZ";class Sh{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let od=0;const El=new O,Ni=new os,Ln=new me,$s=new O,ps=new O,ld=new O,cd=new os,bl=new O(1,0,0),wl=new O(0,1,0),Tl=new O(0,0,1),Al={type:"added"},hd={type:"removed"},Ui={type:"childadded",child:null},la={type:"childremoved",child:null};class Ue extends Pi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:od++}),this.uuid=Hs(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Ue.DEFAULT_UP.clone();const t=new O,e=new Wn,n=new os,i=new O(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new me},normalMatrix:{value:new qt}}),this.matrix=new me,this.matrixWorld=new me,this.matrixAutoUpdate=Ue.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Ue.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Sh,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Ni.setFromAxisAngle(t,e),this.quaternion.multiply(Ni),this}rotateOnWorldAxis(t,e){return Ni.setFromAxisAngle(t,e),this.quaternion.premultiply(Ni),this}rotateX(t){return this.rotateOnAxis(bl,t)}rotateY(t){return this.rotateOnAxis(wl,t)}rotateZ(t){return this.rotateOnAxis(Tl,t)}translateOnAxis(t,e){return El.copy(t).applyQuaternion(this.quaternion),this.position.add(El.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(bl,t)}translateY(t){return this.translateOnAxis(wl,t)}translateZ(t){return this.translateOnAxis(Tl,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Ln.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?$s.copy(t):$s.set(t,e,n);const i=this.parent;this.updateWorldMatrix(!0,!1),ps.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ln.lookAt(ps,$s,this.up):Ln.lookAt($s,ps,this.up),this.quaternion.setFromRotationMatrix(Ln),i&&(Ln.extractRotation(i.matrixWorld),Ni.setFromRotationMatrix(Ln),this.quaternion.premultiply(Ni.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(ce("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Al),Ui.child=t,this.dispatchEvent(Ui),Ui.child=null):ce("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(hd),la.child=t,this.dispatchEvent(la),la.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Ln.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Ln.multiply(t.parent.matrixWorld)),t.applyMatrix4(Ln),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Al),Ui.child=t,this.dispatchEvent(Ui),Ui.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){const a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);const i=this.children;for(let r=0,a=i.length;r<a;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ps,t,ld),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ps,cd,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){const e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);const t=this.pivot;if(t!==null){const e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){const i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){const r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(t){const e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(o=>({...o})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const d=l[c];r(t.shapes,d)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));i.material=o}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let o=0;o<this.children.length;o++)i.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let o=0;o<this.animations.length;o++){const l=this.animations[o];i.animations.push(r(t.animations,l))}}if(e){const o=a(t.geometries),l=a(t.materials),c=a(t.textures),h=a(t.images),d=a(t.shapes),u=a(t.skeletons),m=a(t.animations),g=a(t.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),u.length>0&&(n.skeletons=u),m.length>0&&(n.animations=m),g.length>0&&(n.nodes=g)}return n.object=i,n;function a(o){const l=[];for(const c in o){const h=o[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){const i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}Ue.DEFAULT_UP=new O(0,1,0);Ue.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ue.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class je extends Ue{constructor(){super(),this.isGroup=!0,this.type="Group"}}const ud={type:"move"};class ca{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new je,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new je,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new O,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new O),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new je,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new O,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new O,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const e=this._hand;if(e)for(const n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let i=null,r=null,a=null;const o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(const x of t.hand.values()){const p=e.getJointPose(x,n),f=this._getHandJoint(c,x);p!==null&&(f.matrix.fromArray(p.transform.matrix),f.matrix.decompose(f.position,f.quaternion,f.scale),f.matrixWorldNeedsUpdate=!0,f.jointRadius=p.radius),f.visible=p!==null}const h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],u=h.position.distanceTo(d.position),m=.02,g=.005;c.inputState.pinching&&u>m+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&u<=m-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:t,target:this})));o!==null&&(i=e.getPose(t.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(o.matrix.fromArray(i.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,i.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(i.linearVelocity)):o.hasLinearVelocity=!1,i.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(i.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(ud)))}return o!==null&&(o.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){const n=new je;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}}const yh={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},$n={h:0,s:0,l:0},Js={h:0,s:0,l:0};function ha(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}class Nt{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){const i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Xe){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,ie.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=ie.workingColorSpace){return this.r=t,this.g=e,this.b=n,ie.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=ie.workingColorSpace){if(t=Yu(t,1),e=ne(e,0,1),n=ne(n,0,1),e===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=ha(a,r,t+1/3),this.g=ha(a,r,t),this.b=ha(a,r,t-1/3)}return ie.colorSpaceToWorking(this,i),this}setStyle(t,e=Xe){function n(r){r!==void 0&&parseFloat(r)<1&&Vt("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const a=i[1],o=i[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Vt("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=i[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);Vt("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Xe){const n=yh[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Vt("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Vn(t.r),this.g=Vn(t.g),this.b=Vn(t.b),this}copyLinearToSRGB(t){return this.r=ns(t.r),this.g=ns(t.g),this.b=ns(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Xe){return ie.workingToColorSpace(ke.copy(this),t),Math.round(ne(ke.r*255,0,255))*65536+Math.round(ne(ke.g*255,0,255))*256+Math.round(ne(ke.b*255,0,255))}getHexString(t=Xe){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=ie.workingColorSpace){ie.workingToColorSpace(ke.copy(this),e);const n=ke.r,i=ke.g,r=ke.b,a=Math.max(n,i,r),o=Math.min(n,i,r);let l,c;const h=(o+a)/2;if(o===a)l=0,c=0;else{const d=a-o;switch(c=h<=.5?d/(a+o):d/(2-a-o),a){case n:l=(i-r)/d+(i<r?6:0);break;case i:l=(r-n)/d+2;break;case r:l=(n-i)/d+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=ie.workingColorSpace){return ie.workingToColorSpace(ke.copy(this),e),t.r=ke.r,t.g=ke.g,t.b=ke.b,t}getStyle(t=Xe){ie.workingToColorSpace(ke.copy(this),t);const e=ke.r,n=ke.g,i=ke.b;return t!==Xe?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL($n),this.setHSL($n.h+t,$n.s+e,$n.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL($n),t.getHSL(Js);const n=Fr($n.h,Js.h,e),i=Fr($n.s,Js.s,e),r=Fr($n.l,Js.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const ke=new Nt;Nt.NAMES=yh;class Yo{constructor(t,e=25e-5){this.isFogExp2=!0,this.name="",this.color=new Nt(t),this.density=e}clone(){return new Yo(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}}class qo extends Ue{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Wn,this.environmentIntensity=1,this.environmentRotation=new Wn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}}const cn=new O,Dn=new O,ua=new O,In=new O,Fi=new O,Oi=new O,Rl=new O,da=new O,fa=new O,pa=new O,ma=new Me,ga=new Me,_a=new Me;class pn{constructor(t=new O,e=new O,n=new O){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,i){i.subVectors(n,e),cn.subVectors(t,e),i.cross(cn);const r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(t,e,n,i,r){cn.subVectors(i,e),Dn.subVectors(n,e),ua.subVectors(t,e);const a=cn.dot(cn),o=cn.dot(Dn),l=cn.dot(ua),c=Dn.dot(Dn),h=Dn.dot(ua),d=a*c-o*o;if(d===0)return r.set(0,0,0),null;const u=1/d,m=(c*l-o*h)*u,g=(a*h-o*l)*u;return r.set(1-m-g,g,m)}static containsPoint(t,e,n,i){return this.getBarycoord(t,e,n,i,In)===null?!1:In.x>=0&&In.y>=0&&In.x+In.y<=1}static getInterpolation(t,e,n,i,r,a,o,l){return this.getBarycoord(t,e,n,i,In)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,In.x),l.addScaledVector(a,In.y),l.addScaledVector(o,In.z),l)}static getInterpolatedAttribute(t,e,n,i,r,a){return ma.setScalar(0),ga.setScalar(0),_a.setScalar(0),ma.fromBufferAttribute(t,e),ga.fromBufferAttribute(t,n),_a.fromBufferAttribute(t,i),a.setScalar(0),a.addScaledVector(ma,r.x),a.addScaledVector(ga,r.y),a.addScaledVector(_a,r.z),a}static isFrontFacing(t,e,n,i){return cn.subVectors(n,e),Dn.subVectors(t,e),cn.cross(Dn).dot(i)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,i){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[i]),this}setFromAttributeAndIndices(t,e,n,i){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return cn.subVectors(this.c,this.b),Dn.subVectors(this.a,this.b),cn.cross(Dn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return pn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return pn.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,i,r){return pn.getInterpolation(t,this.a,this.b,this.c,e,n,i,r)}containsPoint(t){return pn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return pn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){const n=this.a,i=this.b,r=this.c;let a,o;Fi.subVectors(i,n),Oi.subVectors(r,n),da.subVectors(t,n);const l=Fi.dot(da),c=Oi.dot(da);if(l<=0&&c<=0)return e.copy(n);fa.subVectors(t,i);const h=Fi.dot(fa),d=Oi.dot(fa);if(h>=0&&d<=h)return e.copy(i);const u=l*d-h*c;if(u<=0&&l>=0&&h<=0&&l-h>0)return a=l/(l-h),e.copy(n).addScaledVector(Fi,a);pa.subVectors(t,r);const m=Fi.dot(pa),g=Oi.dot(pa);if(g>=0&&m<=g)return e.copy(r);const x=m*c-l*g;if(x<=0&&c>=0&&g<=0)return o=c/(c-g),e.copy(n).addScaledVector(Oi,o);const p=h*g-m*d;if(p<=0&&d-h>=0&&m-g>=0)return Rl.subVectors(r,i),o=(d-h)/(d-h+(m-g)),e.copy(i).addScaledVector(Rl,o);const f=1/(p+x+u);return a=x*f,o=u*f,e.copy(n).addScaledVector(Fi,a).addScaledVector(Oi,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}class Li{constructor(t=new O(1/0,1/0,1/0),e=new O(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(hn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(hn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){const n=hn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);const n=t.geometry;if(n!==void 0){const r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,hn):hn.fromBufferAttribute(r,a),hn.applyMatrix4(t.matrixWorld),this.expandByPoint(hn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Qs.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Qs.copy(n.boundingBox)),Qs.applyMatrix4(t.matrixWorld),this.union(Qs)}const i=t.children;for(let r=0,a=i.length;r<a;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,hn),hn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(ms),js.subVectors(this.max,ms),Bi.subVectors(t.a,ms),zi.subVectors(t.b,ms),ki.subVectors(t.c,ms),Jn.subVectors(zi,Bi),Qn.subVectors(ki,zi),_i.subVectors(Bi,ki);let e=[0,-Jn.z,Jn.y,0,-Qn.z,Qn.y,0,-_i.z,_i.y,Jn.z,0,-Jn.x,Qn.z,0,-Qn.x,_i.z,0,-_i.x,-Jn.y,Jn.x,0,-Qn.y,Qn.x,0,-_i.y,_i.x,0];return!xa(e,Bi,zi,ki,js)||(e=[1,0,0,0,1,0,0,0,1],!xa(e,Bi,zi,ki,js))?!1:(tr.crossVectors(Jn,Qn),e=[tr.x,tr.y,tr.z],xa(e,Bi,zi,ki,js))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,hn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(hn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Nn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Nn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Nn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Nn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Nn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Nn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Nn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Nn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Nn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}}const Nn=[new O,new O,new O,new O,new O,new O,new O,new O],hn=new O,Qs=new Li,Bi=new O,zi=new O,ki=new O,Jn=new O,Qn=new O,_i=new O,ms=new O,js=new O,tr=new O,xi=new O;function xa(s,t,e,n,i){for(let r=0,a=s.length-3;r<=a;r+=3){xi.fromArray(s,r);const o=i.x*Math.abs(xi.x)+i.y*Math.abs(xi.y)+i.z*Math.abs(xi.z),l=t.dot(xi),c=e.dot(xi),h=n.dot(xi);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}const ye=new O,er=new se;let dd=0;class Tn extends Pi{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:dd++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Ao,this.updateRanges=[],this.gpuType=mn,this.version=0,this._normalizationScale=t!==void 0?Wo(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)er.fromBufferAttribute(this,e),er.applyMatrix3(t),this.setXY(e,er.x,er.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)ye.fromBufferAttribute(this,e),ye.applyMatrix3(t),this.setXYZ(e,ye.x,ye.y,ye.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)ye.fromBufferAttribute(this,e),ye.applyMatrix4(t),this.setXYZ(e,ye.x,ye.y,ye.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)ye.fromBufferAttribute(this,e),ye.applyNormalMatrix(t),this.setXYZ(e,ye.x,ye.y,ye.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)ye.fromBufferAttribute(this,e),ye.transformDirection(t),this.setXYZ(e,ye.x,ye.y,ye.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){const e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):$u(t,this.array)}_normalize(t){const e=this._normalizationScale;return e!==void 0?Math.round(t*e):Ju(t,this.array)}}class Ko extends Tn{constructor(t,e,n){super(new Uint16Array(t),e,n)}}class Zo extends Tn{constructor(t,e,n){super(new Uint32Array(t),e,n)}}class Ee extends Tn{constructor(t,e,n){super(new Float32Array(t),e,n)}}const fd=new Li,gs=new O,va=new O;class ls{constructor(t=new O,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){const n=this.center;e!==void 0?n.copy(e):fd.setFromPoints(t).getCenter(n);let i=0;for(let r=0,a=t.length;r<a;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){const n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;gs.subVectors(t,this.center);const e=gs.lengthSq();if(e>this.radius*this.radius){const n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(gs,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(va.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(gs.copy(t.center).add(va)),this.expandByPoint(gs.copy(t.center).sub(va))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}}let pd=0;const sn=new me,Ma=new Ue,Gi=new O,$e=new Li,_s=new Li,Pe=new O;class nn extends Pi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:pd++}),this.uuid=Hs(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Hu(t)?Zo:Ko)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){const e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new qt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return sn.makeRotationFromQuaternion(t),this.applyMatrix4(sn),this}rotateX(t){return sn.makeRotationX(t),this.applyMatrix4(sn),this}rotateY(t){return sn.makeRotationY(t),this.applyMatrix4(sn),this}rotateZ(t){return sn.makeRotationZ(t),this.applyMatrix4(sn),this}translate(t,e,n){return sn.makeTranslation(t,e,n),this.applyMatrix4(sn),this}scale(t,e,n){return sn.makeScale(t,e,n),this.applyMatrix4(sn),this}lookAt(t){return Ma.lookAt(t),Ma.updateMatrix(),this.applyMatrix4(Ma.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Gi).negate(),this.translate(Gi.x,Gi.y,Gi.z),this}setFromPoints(t){const e=this.getAttribute("position");if(e===void 0){const n=[];for(let i=0,r=t.length;i<r;i++){const a=t[i];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Ee(n,3))}else{const n=Math.min(t.length,e.count);for(let i=0;i<n;i++){const r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&Vt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Li);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){ce("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new O(-1/0,-1/0,-1/0),new O(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){const r=e[n];$e.setFromBufferAttribute(r),this.morphTargetsRelative?(Pe.addVectors(this.boundingBox.min,$e.min),this.boundingBox.expandByPoint(Pe),Pe.addVectors(this.boundingBox.max,$e.max),this.boundingBox.expandByPoint(Pe)):(this.boundingBox.expandByPoint($e.min),this.boundingBox.expandByPoint($e.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&ce('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ls);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){ce("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new O,1/0);return}if(t){const n=this.boundingSphere.center;if($e.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){const o=e[r];_s.setFromBufferAttribute(o),this.morphTargetsRelative?(Pe.addVectors($e.min,_s.min),$e.expandByPoint(Pe),Pe.addVectors($e.max,_s.max),$e.expandByPoint(Pe)):($e.expandByPoint(_s.min),$e.expandByPoint(_s.max))}$e.getCenter(n);let i=0;for(let r=0,a=t.count;r<a;r++)Pe.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(Pe));if(e)for(let r=0,a=e.length;r<a;r++){const o=e[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Pe.fromBufferAttribute(o,c),l&&(Gi.fromBufferAttribute(t,c),Pe.add(Gi)),i=Math.max(i,n.distanceToSquared(Pe))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&ce('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){ce("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=e.position,i=e.normal,r=e.uv;let a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new Tn(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));const o=[],l=[],c=new Uint8Array(n.count);for(let N=0;N<n.count;N++)o[N]=new O,l[N]=new O;const h=new O,d=new O,u=new O,m=new se,g=new se,x=new se,p=new O,f=new O;function M(N,R,L){c[N]=c[R]=c[L]=1,h.fromBufferAttribute(n,N),d.fromBufferAttribute(n,R),u.fromBufferAttribute(n,L),m.fromBufferAttribute(r,N),g.fromBufferAttribute(r,R),x.fromBufferAttribute(r,L),d.sub(h),u.sub(h),g.sub(m),x.sub(m);const U=1/(g.x*x.y-x.x*g.y);isFinite(U)&&(p.copy(d).multiplyScalar(x.y).addScaledVector(u,-g.y).multiplyScalar(U),f.copy(u).multiplyScalar(g.x).addScaledVector(d,-x.x).multiplyScalar(U),o[N].add(p),o[R].add(p),o[L].add(p),l[N].add(f),l[R].add(f),l[L].add(f))}let b=this.groups;b.length===0&&(b=[{start:0,count:t.count}]);for(let N=0,R=b.length;N<R;++N){const L=b[N],U=L.start,G=L.count;for(let D=U,H=U+G;D<H;D+=3)M(t.getX(D+0),t.getX(D+1),t.getX(D+2))}const E=new O,w=new O,A=new O,_=new O;function y(N){A.fromBufferAttribute(i,N),_.copy(A);const R=o[N];E.copy(R),E.sub(A.multiplyScalar(A.dot(R))).normalize(),w.crossVectors(_,R);const U=w.dot(l[N])<0?-1:1;a.setXYZW(N,E.x,E.y,E.z,U)}for(let N=0,R=n.count;N<R;++N)c[N]&&y(N);this._transformed=!0}computeVertexNormals(){const t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new Tn(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let u=0,m=n.count;u<m;u++)n.setXYZ(u,0,0,0);const i=new O,r=new O,a=new O,o=new O,l=new O,c=new O,h=new O,d=new O;if(t)for(let u=0,m=t.count;u<m;u+=3){const g=t.getX(u+0),x=t.getX(u+1),p=t.getX(u+2);i.fromBufferAttribute(e,g),r.fromBufferAttribute(e,x),a.fromBufferAttribute(e,p),h.subVectors(a,r),d.subVectors(i,r),h.cross(d),o.fromBufferAttribute(n,g),l.fromBufferAttribute(n,x),c.fromBufferAttribute(n,p),o.add(h),l.add(h),c.add(h),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(x,l.x,l.y,l.z),n.setXYZ(p,c.x,c.y,c.z)}else for(let u=0,m=e.count;u<m;u+=3)i.fromBufferAttribute(e,u+0),r.fromBufferAttribute(e,u+1),a.fromBufferAttribute(e,u+2),h.subVectors(a,r),d.subVectors(i,r),h.cross(d),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Pe.fromBufferAttribute(t,e),Pe.normalize(),t.setXYZ(e,Pe.x,Pe.y,Pe.z)}toNonIndexed(){function t(o,l){const c=o.array,h=o.itemSize,d=o.normalized,u=new c.constructor(l.length*h);let m=0,g=0;for(let x=0,p=l.length;x<p;x++){o.isInterleavedBufferAttribute?m=l[x]*o.data.stride+o.offset:m=l[x]*h;for(let f=0;f<h;f++)u[g++]=c[m++]}return new Tn(u,h,d)}if(this.index===null)return Vt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const e=new nn,n=this.index.array,i=this.attributes;for(const o in i){const l=i[o],c=t(l,n);e.setAttribute(o,c)}const r=this.morphAttributes;for(const o in r){const l=[],c=r[o];for(let h=0,d=c.length;h<d;h++){const u=c[h],m=t(u,n);l.push(m)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,l=a.length;o<l;o++){const c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){const t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};const e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});const n=this.attributes;for(const l in n){const c=n[l];t.data.attributes[l]=c.toJSON(t.data)}const i={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let d=0,u=c.length;d<u;d++){const m=c[d];h.push(m.toJSON(t.data))}h.length>0&&(i[l]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const e={};this.name=t.name;const n=t.index;n!==null&&this.setIndex(n.clone());const i=t.attributes;for(const c in i){const h=i[c];this.setAttribute(c,h.clone(e))}const r=t.morphAttributes;for(const c in r){const h=[],d=r[c];for(let u=0,m=d.length;u<m;u++)h.push(d[u].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;const a=t.groups;for(let c=0,h=a.length;c<h;c++){const d=a[c];this.addGroup(d.start,d.count,d.materialIndex)}const o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());const l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}const Sa=new O,md=new O,gd=new qt;class si{constructor(t=new O(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){const i=Sa.subVectors(n,e).cross(md.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){const i=t.delta(Sa),r=this.normal.dot(i);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;const a=-(t.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:e.copy(t.start).addScaledVector(i,a)}intersectsLine(t){const e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){const n=e||gd.getNormalMatrix(t),i=this.coplanarPoint(Sa).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}}let _d=0;class cs extends Pi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:_d++}),this.uuid=Hs(),this.name="",this.type="Material",this.blending=Ls,this.side=Ai,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=eh,this.blendDst=nh,this.blendEquation=ji,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Nt(0,0,0),this.blendAlpha=0,this.depthFunc=Us,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Fu,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ia,this.stencilZFail=ia,this.stencilZPass=ia,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const e in t){const n=t[e];if(n===void 0){Vt(`Material: parameter '${e}' has value of undefined.`);continue}const i=this[e];if(i===void 0){Vt(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){const e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){const a=[];for(const o in r){const l=r[o];delete l.metadata,a.push(l)}return a}if(e){const r=i(t.textures),a=i(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Nt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new si().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new se().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new se().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const e=t.clippingPlanes;let n=null;if(e!==null){const i=e.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}}const Un=new O,ya=new O,nr=new O,ir=new O;class xd{constructor(t=new O,e=new O(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Un)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);const n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const e=Un.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Un.copy(this.origin).addScaledVector(this.direction,e),Un.distanceToSquared(t))}distanceSqToSegment(t,e,n,i){ya.copy(t).add(e).multiplyScalar(.5),nr.copy(e).sub(t).normalize(),ir.copy(this.origin).sub(ya);const r=t.distanceTo(e)*.5,a=-this.direction.dot(nr),o=ir.dot(this.direction),l=-ir.dot(nr),c=ir.lengthSq(),h=Math.abs(1-a*a);let d,u,m,g;if(h>0)if(d=a*l-o,u=a*o-l,g=r*h,d>=0)if(u>=-g)if(u<=g){const x=1/h;d*=x,u*=x,m=d*(d+a*u+2*o)+u*(a*d+u+2*l)+c}else u=r,d=Math.max(0,-(a*u+o)),m=-d*d+u*(u+2*l)+c;else u=-r,d=Math.max(0,-(a*u+o)),m=-d*d+u*(u+2*l)+c;else u<=-g?(d=Math.max(0,-(-a*r+o)),u=d>0?-r:Math.min(Math.max(-r,-l),r),m=-d*d+u*(u+2*l)+c):u<=g?(d=0,u=Math.min(Math.max(-r,-l),r),m=u*(u+2*l)+c):(d=Math.max(0,-(a*r+o)),u=d>0?r:Math.min(Math.max(-r,-l),r),m=-d*d+u*(u+2*l)+c);else u=a>0?-r:r,d=Math.max(0,-(a*u+o)),m=-d*d+u*(u+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,d),i&&i.copy(ya).addScaledVector(nr,u),m}intersectSphere(t,e){if(t.radius<0)return null;Un.subVectors(t.center,this.origin);const n=Un.dot(this.direction),i=Un.dot(Un)-n*n,r=t.radius*t.radius;if(i>r)return null;const a=Math.sqrt(r-i),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){const n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){const e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,i,r,a,o,l;const c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,u=this.origin;return c>=0?(n=(t.min.x-u.x)*c,i=(t.max.x-u.x)*c):(n=(t.max.x-u.x)*c,i=(t.min.x-u.x)*c),h>=0?(r=(t.min.y-u.y)*h,a=(t.max.y-u.y)*h):(r=(t.max.y-u.y)*h,a=(t.min.y-u.y)*h),n>a||r>i||((r>n||isNaN(n))&&(n=r),(a<i||isNaN(i))&&(i=a),d>=0?(o=(t.min.z-u.z)*d,l=(t.max.z-u.z)*d):(o=(t.max.z-u.z)*d,l=(t.min.z-u.z)*d),n>l||o>i)||((o>n||n!==n)&&(n=o),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,e)}intersectsBox(t){return this.intersectBox(t,Un)!==null}intersectTriangle(t,e,n,i,r){const a=this.origin,o=this.direction,l=o.x,c=o.y,h=o.z,d=t.x-a.x,u=t.y-a.y,m=t.z-a.z,g=e.x-a.x,x=e.y-a.y,p=e.z-a.z,f=n.x-a.x,M=n.y-a.y,b=n.z-a.z,E=Math.abs(l),w=Math.abs(c),A=Math.abs(h);let _,y,N,R,L,U,G,D,H,Y,F,tt;if(E>=w&&E>=A?(N=l,U=d,H=g,tt=f,l>=0?(_=c,y=h,R=u,L=m,G=x,D=p,Y=M,F=b):(_=h,y=c,R=m,L=u,G=p,D=x,Y=b,F=M)):w>=A?(N=c,U=u,H=x,tt=M,c>=0?(_=h,y=l,R=m,L=d,G=p,D=g,Y=b,F=f):(_=l,y=h,R=d,L=m,G=g,D=p,Y=f,F=b)):(N=h,U=m,H=p,tt=b,h>=0?(_=l,y=c,R=d,L=u,G=g,D=x,Y=f,F=M):(_=c,y=l,R=u,L=d,G=x,D=g,Y=M,F=f)),N===0)return null;const V=_/N,j=y/N,et=1/N,Tt=R-V*U,Ot=L-j*U,q=G-V*H,_t=D-j*H,At=Y-V*tt,It=F-j*tt,Mt=At*_t-It*q,Wt=Tt*It-Ot*At,jt=q*Ot-_t*Tt;if(i){if(Mt<0||Wt<0||jt<0)return null}else if((Mt<0||Wt<0||jt<0)&&(Mt>0||Wt>0||jt>0))return null;const Bt=Mt+Wt+jt;if(Bt===0)return null;const Kt=et*(Mt*U+Wt*H+jt*tt);return(Bt>0?Kt<0:Kt>0)?null:this.at(Kt/Bt,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Co extends cs{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Nt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Wn,this.combine=Uo,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Cl=new me,vi=new xd,sr=new ls,Pl=new O,rr=new O,ar=new O,or=new O,Ea=new O,lr=new O,Ll=new O,cr=new O;class Fe extends Ue{constructor(t=new nn,e=new Co){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){const o=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){const n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(i,t);const o=this.morphTargetInfluences;if(r&&o){lr.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=o[l],d=r[l];h!==0&&(Ea.fromBufferAttribute(d,t),a?lr.addScaledVector(Ea,h):lr.addScaledVector(Ea.sub(e),h))}e.add(lr)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){const n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),sr.copy(n.boundingSphere),sr.applyMatrix4(r),vi.copy(t.ray).recast(t.near),!(sr.containsPoint(vi.origin)===!1&&(vi.intersectSphere(sr,Pl)===null||vi.origin.distanceToSquared(Pl)>(t.far-t.near)**2))&&(Cl.copy(r).invert(),vi.copy(t.ray).applyMatrix4(Cl),!(n.boundingBox!==null&&vi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,vi)))}_computeIntersections(t,e,n){let i;const r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,u=r.groups,m=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,x=u.length;g<x;g++){const p=u[g],f=a[p.materialIndex],M=Math.max(p.start,m.start),b=Math.min(o.count,Math.min(p.start+p.count,m.start+m.count));for(let E=M,w=b;E<w;E+=3){const A=o.getX(E),_=o.getX(E+1),y=o.getX(E+2);i=hr(this,f,t,n,c,h,d,A,_,y),i&&(i.faceIndex=Math.floor(E/3),i.face.materialIndex=p.materialIndex,e.push(i))}}else{const g=Math.max(0,m.start),x=Math.min(o.count,m.start+m.count);for(let p=g,f=x;p<f;p+=3){const M=o.getX(p),b=o.getX(p+1),E=o.getX(p+2);i=hr(this,a,t,n,c,h,d,M,b,E),i&&(i.faceIndex=Math.floor(p/3),e.push(i))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,x=u.length;g<x;g++){const p=u[g],f=a[p.materialIndex],M=Math.max(p.start,m.start),b=Math.min(l.count,Math.min(p.start+p.count,m.start+m.count));for(let E=M,w=b;E<w;E+=3){const A=E,_=E+1,y=E+2;i=hr(this,f,t,n,c,h,d,A,_,y),i&&(i.faceIndex=Math.floor(E/3),i.face.materialIndex=p.materialIndex,e.push(i))}}else{const g=Math.max(0,m.start),x=Math.min(l.count,m.start+m.count);for(let p=g,f=x;p<f;p+=3){const M=p,b=p+1,E=p+2;i=hr(this,a,t,n,c,h,d,M,b,E),i&&(i.faceIndex=Math.floor(p/3),e.push(i))}}}}function vd(s,t,e,n,i,r,a,o){let l;if(t.side===qe?l=n.intersectTriangle(a,r,i,!0,o):l=n.intersectTriangle(i,r,a,t.side===Ai,o),l===null)return null;cr.copy(o),cr.applyMatrix4(s.matrixWorld);const c=e.ray.origin.distanceTo(cr);return c<e.near||c>e.far?null:{distance:c,point:cr.clone(),object:s}}function hr(s,t,e,n,i,r,a,o,l,c){s.getVertexPosition(o,rr),s.getVertexPosition(l,ar),s.getVertexPosition(c,or);const h=vd(s,t,e,n,rr,ar,or,Ll);if(h){const d=new O;pn.getBarycoord(Ll,rr,ar,or,d),i&&(h.uv=pn.getInterpolatedAttribute(i,o,l,c,d,new se)),r&&(h.uv1=pn.getInterpolatedAttribute(r,o,l,c,d,new se)),a&&(h.normal=pn.getInterpolatedAttribute(a,o,l,c,d,new O),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const u={a:o,b:l,c,normal:new O,materialIndex:0};pn.getNormal(rr,ar,or,u.normal),h.face=u,h.barycoord=d}return h}class Eh extends He{constructor(t=null,e=1,n=1,i,r,a,o,l,c=Ne,h=Ne,d,u){super(null,a,o,l,c,h,i,r,d,u),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Xr extends Tn{constructor(t,e,n,i=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const Hi=new me,Dl=new me,ur=[],Il=new Li,Md=new me,xs=new Fe,vs=new ls;class bh extends Fe{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new Xr(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,Md)}computeBoundingBox(){const t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new Li),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,Hi),Il.copy(t.boundingBox).applyMatrix4(Hi),this.boundingBox.union(Il)}computeBoundingSphere(){const t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new ls),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,Hi),vs.copy(t.boundingSphere).applyMatrix4(Hi),this.boundingSphere.union(vs)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),this.morphTexture=t.morphTexture!==null?t.morphTexture.clone():null,this.instanceColor=t.instanceColor!==null?t.instanceColor.clone():null,this.count=t.count,this.boundingBox=t.boundingBox!==null?t.boundingBox.clone():null,this.boundingSphere=t.boundingSphere!==null?t.boundingSphere.clone():null,this}getColorAt(t,e){return this.instanceColor===null?e.setRGB(1,1,1):e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){return e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){const n=e.morphTargetInfluences,i=this.morphTexture.source.data.data,r=n.length+1,a=t*r+1;for(let o=0;o<n.length;o++)n[o]=i[a+o]}raycast(t,e){const n=this.matrixWorld,i=this.count;if(xs.geometry=this.geometry,xs.material=this.material,xs.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),vs.copy(this.boundingSphere),vs.applyMatrix4(n),t.ray.intersectsSphere(vs)!==!1))for(let r=0;r<i;r++){this.getMatrixAt(r,Hi),Dl.multiplyMatrices(n,Hi),xs.matrixWorld=Dl,xs.raycast(t,ur);for(let a=0,o=ur.length;a<o;a++){const l=ur[a];l.instanceId=r,l.object=this,e.push(l)}ur.length=0}}setColorAt(t,e){return this.instanceColor===null&&(this.instanceColor=new Xr(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3),this}setMatrixAt(t,e){return e.toArray(this.instanceMatrix.array,t*16),this}setMorphAt(t,e){const n=e.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new Eh(new Float32Array(i*this.count),i,this.count,ko,mn));const r=this.morphTexture.source.data.data;let a=0;for(let c=0;c<n.length;c++)a+=n[c];const o=this.geometry.morphTargetsRelative?1:1-a,l=i*t;return r[l]=o,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}}const Mi=new ls,Sd=new se(.5,.5),dr=new O;class zs{constructor(t=new si,e=new si,n=new si,i=new si,r=new si,a=new si){this.planes=[t,e,n,i,r,a]}set(t,e,n,i,r,a){const o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(i),o[4].copy(r),o[5].copy(a),this}copy(t){const e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=gn,n=!1){const i=this.planes,r=t.elements,a=r[0],o=r[1],l=r[2],c=r[3],h=r[4],d=r[5],u=r[6],m=r[7],g=r[8],x=r[9],p=r[10],f=r[11],M=r[12],b=r[13],E=r[14],w=r[15];if(i[0].setComponents(c-a,m-h,f-g,w-M).normalize(),i[1].setComponents(c+a,m+h,f+g,w+M).normalize(),i[2].setComponents(c+o,m+d,f+x,w+b).normalize(),i[3].setComponents(c-o,m-d,f-x,w-b).normalize(),n)i[4].setComponents(l,u,p,E).normalize(),i[5].setComponents(c-l,m-u,f-p,w-E).normalize();else if(i[4].setComponents(c-l,m-u,f-p,w-E).normalize(),e===gn)i[5].setComponents(c+l,m+u,f+p,w+E).normalize();else if(e===Bs)i[5].setComponents(l,u,p,E).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Mi.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Mi.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Mi)}intersectsSprite(t){Mi.center.set(0,0,0);const e=Sd.distanceTo(t.center);return Mi.radius=.7071067811865476+e,Mi.applyMatrix4(t.matrixWorld),this.intersectsSphere(Mi)}intersectsSphere(t){const e=this.planes,n=t.center,i=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(t){const e=this.planes;for(let n=0;n<6;n++){const i=e[n];if(dr.x=i.normal.x>0?t.max.x:t.min.x,dr.y=i.normal.y>0?t.max.y:t.min.y,dr.z=i.normal.z>0?t.max.z:t.min.z,i.distanceToPoint(dr)<0)return!1}return!0}containsPoint(t){const e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}const Nl=new me;class $o{constructor(){this.coordinateSystem=gn,this._frustums=[],this._count=0}setFromArrayCamera(t){const e=t.cameras,n=this._frustums;for(let i=0;i<e.length;i++){const r=e[i];Nl.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[i]===void 0&&(n[i]=new zs),n[i].setFromProjectionMatrix(Nl,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){const e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsObject(t))return!0;return!1}intersectsSprite(t){const e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSprite(t))return!0;return!1}intersectsSphere(t){const e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSphere(t))return!0;return!1}intersectsBox(t){const e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsBox(t))return!0;return!1}containsPoint(t){const e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;const e=this._frustums,n=t._frustums;for(let i=0;i<t._count;i++)e[i]===void 0&&(e[i]=new zs),e[i].copy(n[i]);return this._count=t._count,this}clone(){return new $o().copy(this)}}class wh extends He{constructor(t=[],e=is,n,i,r,a,o,l,c,h){super(t,e,n,i,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class Th extends He{constructor(t,e,n,i,r,a,o,l,c){super(t,e,n,i,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class rs extends He{constructor(t,e,n=An,i,r,a,o=Ne,l=Ne,c,h=hi,d=1){if(h!==hi&&h!==oi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const u={width:t,height:e,depth:d};super(u,i,r,a,o,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Xo(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){const e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}}class Ah extends rs{constructor(t,e=An,n=is,i,r,a=Ne,o=Ne,l,c=hi){const h={width:t,height:t,depth:1},d=[h,h,h,h,h,h];super(t,t,e,n,i,r,a,o,l,c),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}}class Rh extends He{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}}class fi extends nn{constructor(t=1,e=1,n=1,i=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:a};const o=this;i=Math.floor(i),r=Math.floor(r),a=Math.floor(a);const l=[],c=[],h=[],d=[];let u=0,m=0;g("z","y","x",-1,-1,n,e,t,a,r,0),g("z","y","x",1,-1,n,e,-t,a,r,1),g("x","z","y",1,1,t,n,e,i,a,2),g("x","z","y",1,-1,t,n,-e,i,a,3),g("x","y","z",1,-1,t,e,n,i,r,4),g("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new Ee(c,3)),this.setAttribute("normal",new Ee(h,3)),this.setAttribute("uv",new Ee(d,2));function g(x,p,f,M,b,E,w,A,_,y,N){const R=E/_,L=w/y,U=E/2,G=w/2,D=A/2,H=_+1,Y=y+1;let F=0,tt=0;const V=new O;for(let j=0;j<Y;j++){const et=j*L-G;for(let Tt=0;Tt<H;Tt++){const Ot=Tt*R-U;V[x]=Ot*M,V[p]=et*b,V[f]=D,c.push(V.x,V.y,V.z),V[x]=0,V[p]=0,V[f]=A>0?1:-1,h.push(V.x,V.y,V.z),d.push(Tt/_),d.push(1-j/y),F+=1}}for(let j=0;j<y;j++)for(let et=0;et<_;et++){const Tt=u+et+H*j,Ot=u+et+H*(j+1),q=u+(et+1)+H*(j+1),_t=u+(et+1)+H*j;l.push(Tt,Ot,_t),l.push(Ot,q,_t),tt+=6}o.addGroup(m,tt,N),m+=tt,u+=F}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new fi(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}class ui extends nn{constructor(t=1,e=1,n=1,i=32,r=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:i,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:l};const c=this;i=Math.floor(i),r=Math.floor(r);const h=[],d=[],u=[],m=[];let g=0;const x=[],p=n/2;let f=0;M(),a===!1&&(t>0&&b(!0),e>0&&b(!1)),this.setIndex(h),this.setAttribute("position",new Ee(d,3)),this.setAttribute("normal",new Ee(u,3)),this.setAttribute("uv",new Ee(m,2));function M(){const E=new O,w=new O;let A=0;const _=(e-t)/n;for(let y=0;y<=r;y++){const N=[],R=y/r,L=R*(e-t)+t;for(let U=0;U<=i;U++){const G=U/i,D=G*l+o,H=Math.sin(D),Y=Math.cos(D);w.x=L*H,w.y=-R*n+p,w.z=L*Y,d.push(w.x,w.y,w.z),E.set(H,_,Y).normalize(),u.push(E.x,E.y,E.z),m.push(G,1-R),N.push(g++)}x.push(N)}for(let y=0;y<i;y++)for(let N=0;N<r;N++){const R=x[N][y],L=x[N+1][y],U=x[N+1][y+1],G=x[N][y+1];(t>0||N!==0)&&(h.push(R,L,G),A+=3),(e>0||N!==r-1)&&(h.push(L,U,G),A+=3)}c.addGroup(f,A,0),f+=A}function b(E){const w=g,A=new se,_=new O;let y=0;const N=E===!0?t:e,R=E===!0?1:-1;for(let U=1;U<=i;U++)d.push(0,p*R,0),u.push(0,R,0),m.push(.5,.5),g++;const L=g;for(let U=0;U<=i;U++){const D=U/i*l+o,H=Math.cos(D),Y=Math.sin(D);_.x=N*Y,_.y=p*R,_.z=N*H,d.push(_.x,_.y,_.z),u.push(0,R,0),A.x=H*.5+.5,A.y=Y*.5*R+.5,m.push(A.x,A.y),g++}for(let U=0;U<i;U++){const G=w+U,D=L+U;E===!0?h.push(D,D+1,G):h.push(D+1,D,G),y+=3}c.addGroup(f,y,E===!0?1:2),f+=y}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new ui(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class hs extends nn{constructor(t=1,e=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:i};const r=t/2,a=e/2,o=Math.floor(n),l=Math.floor(i),c=o+1,h=l+1,d=t/o,u=e/l,m=[],g=[],x=[],p=[];for(let f=0;f<h;f++){const M=f*u-a;for(let b=0;b<c;b++){const E=b*d-r;g.push(E,-M,0),x.push(0,0,1),p.push(b/o),p.push(1-f/l)}}for(let f=0;f<l;f++)for(let M=0;M<o;M++){const b=M+c*f,E=M+c*(f+1),w=M+1+c*(f+1),A=M+1+c*f;m.push(b,E,A),m.push(E,w,A)}this.setIndex(m),this.setAttribute("position",new Ee(g,3)),this.setAttribute("normal",new Ee(x,3)),this.setAttribute("uv",new Ee(p,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new hs(t.width,t.height,t.widthSegments,t.heightSegments)}}class ks extends nn{constructor(t=1,e=32,n=16,i=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:i,phiLength:r,thetaStart:a,thetaLength:o},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));const l=Math.min(a+o,Math.PI);let c=0;const h=[],d=new O,u=new O,m=[],g=[],x=[],p=[];for(let f=0;f<=n;f++){const M=[],b=f/n,E=a+b*o,w=t*Math.cos(E),A=Math.sqrt(t*t-w*w);let _=0;f===0&&a===0?_=.5/e:f===n&&l===Math.PI&&(_=-.5/e);for(let y=0;y<=e;y++){const N=y/e,R=i+N*r;d.x=-A*Math.cos(R),d.y=w,d.z=A*Math.sin(R),g.push(d.x,d.y,d.z),u.copy(d).normalize(),x.push(u.x,u.y,u.z),p.push(N+_,1-b),M.push(c++)}h.push(M)}for(let f=0;f<n;f++)for(let M=0;M<e;M++){const b=h[f][M+1],E=h[f][M],w=h[f+1][M],A=h[f+1][M+1];(f!==0||a>0)&&m.push(b,E,A),(f!==n-1||l<Math.PI)&&m.push(E,w,A)}this.setIndex(m),this.setAttribute("position",new Ee(g,3)),this.setAttribute("normal",new Ee(x,3)),this.setAttribute("uv",new Ee(p,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new ks(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}function as(s){const t={};for(const e in s){t[e]={};for(const n in s[e]){const i=s[e][n];if(Ul(i))i.isRenderTargetTexture?(Vt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(Ul(i[0])){const r=[];for(let a=0,o=i.length;a<o;a++)r[a]=i[a].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function We(s){const t={};for(let e=0;e<s.length;e++){const n=as(s[e]);for(const i in n)t[i]=n[i]}return t}function Ul(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function yd(s){const t=[];for(let e=0;e<s.length;e++)t.push(s[e].clone());return t}function Ch(s){const t=s.getRenderTarget();return t===null?s.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:ie.workingColorSpace}const Ed={clone:as,merge:We};var bd=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,wd=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class di extends cs{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=bd,this.fragmentShader=wd,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=as(t.uniforms),this.uniformsGroups=yd(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){const e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(const i in this.uniforms){const a=this.uniforms[i].value;a&&a.isTexture?e.uniforms[i]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[i]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[i]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[i]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[i]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[i]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[i]={type:"m4",value:a.toArray()}:e.uniforms[i]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(const n in t.uniforms){const i=t.uniforms[n];switch(this.uniforms[n]={},i.type){case"t":this.uniforms[n].value=e[i.value]||null;break;case"c":this.uniforms[n].value=new Nt().setHex(i.value);break;case"v2":this.uniforms[n].value=new se().fromArray(i.value);break;case"v3":this.uniforms[n].value=new O().fromArray(i.value);break;case"v4":this.uniforms[n].value=new Me().fromArray(i.value);break;case"m3":this.uniforms[n].value=new qt().fromArray(i.value);break;case"m4":this.uniforms[n].value=new me().fromArray(i.value);break;default:this.uniforms[n].value=i.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(const n in t.extensions)this.extensions[n]=t.extensions[n];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}}class Td extends di{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class Ke extends cs{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Nt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Nt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Gr,this.normalScale=new se(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Wn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class ba extends cs{constructor(t){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new Nt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Nt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Gr,this.normalScale=new se(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Wn,this.combine=Uo,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.envMapIntensity=t.envMapIntensity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class Ad extends cs{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Nu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class Rd extends cs{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}class Ph extends Ue{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Nt(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}}class Lh extends Ph{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ue.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Nt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){const e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}}const wa=new me,Fl=new O,Ol=new O;class Cd{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new se(512,512),this.mapType=tn,this.map=null,this.mapPass=null,this.matrix=new me,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new zs,this._frameExtents=new se(1,1),this._viewportCount=1,this._viewports=[new Me(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){const e=this.camera;Fl.setFromMatrixPosition(t.matrixWorld),e.position.copy(Fl),Ol.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Ol),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,n,i){wa.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),n.setFromProjectionMatrix(wa,t.coordinateSystem,t.reversedDepth);const r=this._frameExtents,a=i?i.z/r.x:1,o=i?i.w/r.y:1,l=i?i.x/r.x:0,c=i?i.y/r.y:0;t.coordinateSystem===Bs||t.reversedDepth?e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),e.multiply(wa)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}const fr=new O,pr=new os,_n=new O;class Dh extends Ue{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new me,this.projectionMatrix=new me,this.projectionMatrixInverse=new me,this.coordinateSystem=gn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(fr,pr,_n),_n.x===1&&_n.y===1&&_n.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(fr,pr,_n.set(1,1,1)).invert()}updateWorldMatrix(t,e,n=!1){super.updateWorldMatrix(t,e,n),this.matrixWorld.decompose(fr,pr,_n),_n.x===1&&_n.y===1&&_n.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(fr,pr,_n.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}const jn=new O,Bl=new se,zl=new se;class dn extends Dh{constructor(t=50,e=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const e=.5*this.getFilmHeight()/t;this.fov=Ro*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(Ur*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Ro*2*Math.atan(Math.tan(Ur*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){jn.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(jn.x,jn.y).multiplyScalar(-t/jn.z),jn.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(jn.x,jn.y).multiplyScalar(-t/jn.z)}getViewSize(t,e){return this.getViewBounds(t,Bl,zl),e.subVectors(zl,Bl)}setViewOffset(t,e,n,i,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let e=t*Math.tan(Ur*.5*this.fov)/this.zoom,n=2*e,i=this.aspect*n,r=-.5*i;const a=this.view;if(this.view!==null&&this.view.enabled){const l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*i/l,e-=a.offsetY*n/c,i*=a.width/l,n*=a.height/c}const o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}}class Ih extends Dh{constructor(t=-1,e=1,n=1,i=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=i,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,i,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let r=n-t,a=n+t,o=i+e,l=i-e;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}}class Pd extends Cd{constructor(){super(new Ih(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Nh extends Ph{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ue.DEFAULT_UP),this.updateMatrix(),this.target=new Ue,this.shadow=new Pd}dispose(){super.dispose(),this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){const e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}}const Vi=-90,Wi=1;class Po extends Ue{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new dn(Vi,Wi,t,e);i.layers=this.layers,this.add(i);const r=new dn(Vi,Wi,t,e);r.layers=this.layers,this.add(r);const a=new dn(Vi,Wi,t,e);a.layers=this.layers,this.add(a);const o=new dn(Vi,Wi,t,e);o.layers=this.layers,this.add(o);const l=new dn(Vi,Wi,t,e);l.layers=this.layers,this.add(l);const c=new dn(Vi,Wi,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const t=this.coordinateSystem,e=this.children.concat(),[n,i,r,a,o,l]=e;for(const c of e)this.remove(c);if(t===gn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===Bs)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,a,o,l,c,h]=this.children,d=t.getRenderTarget(),u=t.getActiveCubeFace(),m=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;const x=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let p=!1;t.isWebGLRenderer===!0?p=t.state.buffers.depth.getReversed():p=t.reversedDepthBuffer,t.setRenderTarget(n,0,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(n,1,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(n,2,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(n,3,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),t.setRenderTarget(n,4,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),n.texture.mipmapsAutoUpdate=x,t.setRenderTarget(n,5,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,h),t.setRenderTarget(d,u,m),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}}class Ld extends dn{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}}function kl(s,t,e,n){const i=Dd(n);switch(e){case ph:return s*t;case ko:return s*t/i.components*i.byteLength;case Go:return s*t/i.components*i.byteLength;case Ci:return s*t*2/i.components*i.byteLength;case Ho:return s*t*2/i.components*i.byteLength;case mh:return s*t*3/i.components*i.byteLength;case bn:return s*t*4/i.components*i.byteLength;case Vo:return s*t*4/i.components*i.byteLength;case Pr:case Lr:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case Dr:case Ir:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Ja:case ja:return Math.max(s,16)*Math.max(t,8)/4;case $a:case Qa:return Math.max(s,8)*Math.max(t,8)/2;case to:case eo:case io:case so:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case no:case zr:case ro:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case ao:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case oo:return Math.floor((s+4)/5)*Math.floor((t+3)/4)*16;case lo:return Math.floor((s+4)/5)*Math.floor((t+4)/5)*16;case co:return Math.floor((s+5)/6)*Math.floor((t+4)/5)*16;case ho:return Math.floor((s+5)/6)*Math.floor((t+5)/6)*16;case uo:return Math.floor((s+7)/8)*Math.floor((t+4)/5)*16;case fo:return Math.floor((s+7)/8)*Math.floor((t+5)/6)*16;case po:return Math.floor((s+7)/8)*Math.floor((t+7)/8)*16;case mo:return Math.floor((s+9)/10)*Math.floor((t+4)/5)*16;case go:return Math.floor((s+9)/10)*Math.floor((t+5)/6)*16;case _o:return Math.floor((s+9)/10)*Math.floor((t+7)/8)*16;case xo:return Math.floor((s+9)/10)*Math.floor((t+9)/10)*16;case vo:return Math.floor((s+11)/12)*Math.floor((t+9)/10)*16;case Mo:return Math.floor((s+11)/12)*Math.floor((t+11)/12)*16;case So:case yo:case Eo:return Math.ceil(s/4)*Math.ceil(t/4)*16;case bo:case wo:return Math.ceil(s/4)*Math.ceil(t/4)*8;case kr:case To:return Math.ceil(s/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Dd(s){switch(s){case tn:case hh:return{byteLength:1,components:1};case Os:case uh:case Rn:return{byteLength:2,components:1};case Bo:case zo:return{byteLength:2,components:4};case An:case Oo:case mn:return{byteLength:4,components:1};case dh:case fh:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:No}}));typeof window<"u"&&(window.__THREE__?Vt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=No);function Uh(){let s=null,t=!1,e=null,n=null;function i(r,a){n=s.requestAnimationFrame(i),e(r,a)}return{start:function(){t!==!0&&e!==null&&s!==null&&(n=s.requestAnimationFrame(i),t=!0)},stop:function(){s!==null&&s.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){s=r}}}function Id(s){const t=new WeakMap;function e(o,l){const c=o.array,h=o.usage,d=c.byteLength,u=s.createBuffer();s.bindBuffer(l,u),s.bufferData(l,c,h),o.onUploadCallback();let m;if(c instanceof Float32Array)m=s.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)m=s.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?m=s.HALF_FLOAT:m=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)m=s.SHORT;else if(c instanceof Uint32Array)m=s.UNSIGNED_INT;else if(c instanceof Int32Array)m=s.INT;else if(c instanceof Int8Array)m=s.BYTE;else if(c instanceof Uint8Array)m=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)m=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:u,type:m,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:d}}function n(o,l,c){const h=l.array,d=l.updateRanges;if(s.bindBuffer(c,o),d.length===0)s.bufferSubData(c,0,h);else{d.sort((m,g)=>m.start-g.start);let u=0;for(let m=1;m<d.length;m++){const g=d[u],x=d[m];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++u,d[u]=x)}d.length=u+1;for(let m=0,g=d.length;m<g;m++){const x=d[m];s.bufferSubData(c,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}l.clearUpdateRanges()}l.onUploadCallback()}function i(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const l=t.get(o);l&&(s.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:i,remove:r,update:a}}var Nd=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Ud=`#ifdef USE_ALPHAHASH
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
#endif`,Fd=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Od=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Bd=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,zd=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,kd=`#ifdef USE_AOMAP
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
#endif`,Gd=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Hd=`#ifdef USE_BATCHING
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
#endif`,Vd=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Wd=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Xd=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Yd=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,qd=`#ifdef USE_IRIDESCENCE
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
#endif`,Kd=`#ifdef USE_BUMPMAP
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
#endif`,Zd=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,$d=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Jd=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Qd=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,jd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,tf=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,ef=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,nf=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,sf=`#define PI 3.141592653589793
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
} // validated`,rf=`vec3 transformedNormal = objectNormal;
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
#endif`,af=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,of=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,lf=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,cf=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,hf="gl_FragColor = linearToOutputTexel( gl_FragColor );",uf=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,df=`#ifdef USE_ENVMAP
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
#endif`,ff=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,pf=`#ifdef USE_ENVMAP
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
#endif`,mf=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,gf=`#ifdef USE_ENVMAP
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
#endif`,_f=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,xf=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,vf=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Mf=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Sf=`#ifdef USE_GRADIENTMAP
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
}`,yf=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Ef=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,bf=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,wf=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,Tf=`#ifdef USE_ENVMAP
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
#endif`,Af=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Rf=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Cf=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Pf=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Lf=`PhysicalMaterial material;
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
#endif`,Df=`uniform sampler2D dfgLUT;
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
}`,If=`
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
#endif`,Nf=`#if defined( RE_IndirectDiffuse )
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
#endif`,Uf=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Ff=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Of=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Bf=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,zf=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,kf=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Gf=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Hf=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Vf=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Wf=`#if defined( USE_POINTS_UV )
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
#endif`,Xf=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Yf=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,qf=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Kf=`#if defined( USE_MORPHCOLORS )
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
#endif`,Zf=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,$f=`#ifdef USE_MORPHTARGETS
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
#endif`,Jf=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Qf=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,jf=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,tp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ep=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,np=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,ip=`#ifdef USE_NORMALMAP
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
#endif`,sp=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,rp=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,ap=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,op=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,lp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,cp=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,hp=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,up=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,fp=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,pp=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,mp=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,gp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,_p=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,xp=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,vp=`float getShadowMask() {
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
}`,Mp=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Sp=`#ifdef USE_SKINNING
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
#endif`,yp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Ep=`#ifdef USE_SKINNING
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
#endif`,bp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,wp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Tp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Ap=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Rp=`#ifdef USE_TRANSMISSION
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
#endif`,Cp=`#ifdef USE_TRANSMISSION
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
#endif`,Pp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Lp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Dp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ip=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const Np=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Up=`uniform sampler2D t2D;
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
}`,Fp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Op=`uniform float backgroundBlurriness;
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
}`,Bp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,zp=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,kp=`#include <common>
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
}`,Gp=`#if DEPTH_PACKING == 3200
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
}`,Hp=`#define DISTANCE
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
}`,Vp=`#define DISTANCE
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
}`,Wp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Xp=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Yp=`uniform float scale;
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
}`,qp=`uniform vec3 diffuse;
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
}`,Kp=`#include <common>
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
}`,Zp=`uniform vec3 diffuse;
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
}`,$p=`#define LAMBERT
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
}`,Jp=`#define LAMBERT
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
}`,Qp=`#define MATCAP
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
}`,jp=`#define MATCAP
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
}`,tm=`#define NORMAL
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
}`,em=`#define NORMAL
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
}`,nm=`#define PHONG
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
}`,im=`#define PHONG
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
}`,sm=`#define STANDARD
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
}`,rm=`#define STANDARD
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
}`,am=`#define TOON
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
}`,om=`#define TOON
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
}`,lm=`uniform float size;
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
}`,cm=`uniform vec3 diffuse;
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
}`,hm=`#include <common>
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
}`,um=`uniform vec3 color;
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
}`,dm=`uniform float rotation;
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
}`,fm=`uniform vec3 diffuse;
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
}`,Jt={alphahash_fragment:Nd,alphahash_pars_fragment:Ud,alphamap_fragment:Fd,alphamap_pars_fragment:Od,alphatest_fragment:Bd,alphatest_pars_fragment:zd,aomap_fragment:kd,aomap_pars_fragment:Gd,batching_pars_vertex:Hd,batching_vertex:Vd,begin_vertex:Wd,beginnormal_vertex:Xd,bsdfs:Yd,iridescence_fragment:qd,bumpmap_pars_fragment:Kd,clipping_planes_fragment:Zd,clipping_planes_pars_fragment:$d,clipping_planes_pars_vertex:Jd,clipping_planes_vertex:Qd,color_fragment:jd,color_pars_fragment:tf,color_pars_vertex:ef,color_vertex:nf,common:sf,defaultnormal_vertex:rf,displacementmap_pars_vertex:af,displacementmap_vertex:of,emissivemap_fragment:lf,emissivemap_pars_fragment:cf,colorspace_fragment:hf,colorspace_pars_fragment:uf,envmap_fragment:df,envmap_common_pars_fragment:ff,envmap_pars_fragment:pf,envmap_pars_vertex:mf,envmap_physical_pars_fragment:Tf,envmap_vertex:gf,fog_vertex:_f,fog_pars_vertex:xf,fog_fragment:vf,fog_pars_fragment:Mf,gradientmap_pars_fragment:Sf,lightmap_pars_fragment:yf,lights_lambert_fragment:Ef,lights_lambert_pars_fragment:bf,lights_pars_begin:wf,lights_toon_fragment:Af,lights_toon_pars_fragment:Rf,lights_phong_fragment:Cf,lights_phong_pars_fragment:Pf,lights_physical_fragment:Lf,lights_physical_pars_fragment:Df,lights_fragment_begin:If,lights_fragment_maps:Nf,lights_fragment_end:Uf,lightprobes_pars_fragment:Ff,logdepthbuf_fragment:Of,logdepthbuf_pars_fragment:Bf,logdepthbuf_pars_vertex:zf,logdepthbuf_vertex:kf,map_fragment:Gf,map_pars_fragment:Hf,map_particle_fragment:Vf,map_particle_pars_fragment:Wf,metalnessmap_fragment:Xf,metalnessmap_pars_fragment:Yf,morphinstance_vertex:qf,morphcolor_vertex:Kf,morphnormal_vertex:Zf,morphtarget_pars_vertex:$f,morphtarget_vertex:Jf,normal_fragment_begin:Qf,normal_fragment_maps:jf,normal_pars_fragment:tp,normal_pars_vertex:ep,normal_vertex:np,normalmap_pars_fragment:ip,clearcoat_normal_fragment_begin:sp,clearcoat_normal_fragment_maps:rp,clearcoat_pars_fragment:ap,iridescence_pars_fragment:op,opaque_fragment:lp,packing:cp,premultiplied_alpha_fragment:hp,project_vertex:up,dithering_fragment:dp,dithering_pars_fragment:fp,roughnessmap_fragment:pp,roughnessmap_pars_fragment:mp,shadowmap_pars_fragment:gp,shadowmap_pars_vertex:_p,shadowmap_vertex:xp,shadowmask_pars_fragment:vp,skinbase_vertex:Mp,skinning_pars_vertex:Sp,skinning_vertex:yp,skinnormal_vertex:Ep,specularmap_fragment:bp,specularmap_pars_fragment:wp,tonemapping_fragment:Tp,tonemapping_pars_fragment:Ap,transmission_fragment:Rp,transmission_pars_fragment:Cp,uv_pars_fragment:Pp,uv_pars_vertex:Lp,uv_vertex:Dp,worldpos_vertex:Ip,background_vert:Np,background_frag:Up,backgroundCube_vert:Fp,backgroundCube_frag:Op,cube_vert:Bp,cube_frag:zp,depth_vert:kp,depth_frag:Gp,distance_vert:Hp,distance_frag:Vp,equirect_vert:Wp,equirect_frag:Xp,linedashed_vert:Yp,linedashed_frag:qp,meshbasic_vert:Kp,meshbasic_frag:Zp,meshlambert_vert:$p,meshlambert_frag:Jp,meshmatcap_vert:Qp,meshmatcap_frag:jp,meshnormal_vert:tm,meshnormal_frag:em,meshphong_vert:nm,meshphong_frag:im,meshphysical_vert:sm,meshphysical_frag:rm,meshtoon_vert:am,meshtoon_frag:om,points_vert:lm,points_frag:cm,shadow_vert:hm,shadow_frag:um,sprite_vert:dm,sprite_frag:fm},yt={common:{diffuse:{value:new Nt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new qt},alphaMap:{value:null},alphaMapTransform:{value:new qt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new qt}},envmap:{envMap:{value:null},envMapRotation:{value:new qt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new qt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new qt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new qt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new qt},normalScale:{value:new se(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new qt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new qt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new qt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new qt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Nt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Nt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new qt},alphaTest:{value:0},uvTransform:{value:new qt}},sprite:{diffuse:{value:new Nt(16777215)},opacity:{value:1},center:{value:new se(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new qt},alphaMap:{value:null},alphaMapTransform:{value:new qt},alphaTest:{value:0}}},yn={basic:{uniforms:We([yt.common,yt.specularmap,yt.envmap,yt.aomap,yt.lightmap,yt.fog]),vertexShader:Jt.meshbasic_vert,fragmentShader:Jt.meshbasic_frag},lambert:{uniforms:We([yt.common,yt.specularmap,yt.envmap,yt.aomap,yt.lightmap,yt.emissivemap,yt.bumpmap,yt.normalmap,yt.displacementmap,yt.fog,yt.lights,{emissive:{value:new Nt(0)},envMapIntensity:{value:1}}]),vertexShader:Jt.meshlambert_vert,fragmentShader:Jt.meshlambert_frag},phong:{uniforms:We([yt.common,yt.specularmap,yt.envmap,yt.aomap,yt.lightmap,yt.emissivemap,yt.bumpmap,yt.normalmap,yt.displacementmap,yt.fog,yt.lights,{emissive:{value:new Nt(0)},specular:{value:new Nt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Jt.meshphong_vert,fragmentShader:Jt.meshphong_frag},standard:{uniforms:We([yt.common,yt.envmap,yt.aomap,yt.lightmap,yt.emissivemap,yt.bumpmap,yt.normalmap,yt.displacementmap,yt.roughnessmap,yt.metalnessmap,yt.fog,yt.lights,{emissive:{value:new Nt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Jt.meshphysical_vert,fragmentShader:Jt.meshphysical_frag},toon:{uniforms:We([yt.common,yt.aomap,yt.lightmap,yt.emissivemap,yt.bumpmap,yt.normalmap,yt.displacementmap,yt.gradientmap,yt.fog,yt.lights,{emissive:{value:new Nt(0)}}]),vertexShader:Jt.meshtoon_vert,fragmentShader:Jt.meshtoon_frag},matcap:{uniforms:We([yt.common,yt.bumpmap,yt.normalmap,yt.displacementmap,yt.fog,{matcap:{value:null}}]),vertexShader:Jt.meshmatcap_vert,fragmentShader:Jt.meshmatcap_frag},points:{uniforms:We([yt.points,yt.fog]),vertexShader:Jt.points_vert,fragmentShader:Jt.points_frag},dashed:{uniforms:We([yt.common,yt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Jt.linedashed_vert,fragmentShader:Jt.linedashed_frag},depth:{uniforms:We([yt.common,yt.displacementmap]),vertexShader:Jt.depth_vert,fragmentShader:Jt.depth_frag},normal:{uniforms:We([yt.common,yt.bumpmap,yt.normalmap,yt.displacementmap,{opacity:{value:1}}]),vertexShader:Jt.meshnormal_vert,fragmentShader:Jt.meshnormal_frag},sprite:{uniforms:We([yt.sprite,yt.fog]),vertexShader:Jt.sprite_vert,fragmentShader:Jt.sprite_frag},background:{uniforms:{uvTransform:{value:new qt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Jt.background_vert,fragmentShader:Jt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new qt}},vertexShader:Jt.backgroundCube_vert,fragmentShader:Jt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Jt.cube_vert,fragmentShader:Jt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Jt.equirect_vert,fragmentShader:Jt.equirect_frag},distance:{uniforms:We([yt.common,yt.displacementmap,{referencePosition:{value:new O},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Jt.distance_vert,fragmentShader:Jt.distance_frag},shadow:{uniforms:We([yt.lights,yt.fog,{color:{value:new Nt(0)},opacity:{value:1}}]),vertexShader:Jt.shadow_vert,fragmentShader:Jt.shadow_frag}};yn.physical={uniforms:We([yn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new qt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new qt},clearcoatNormalScale:{value:new se(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new qt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new qt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new qt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new qt},sheen:{value:0},sheenColor:{value:new Nt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new qt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new qt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new qt},transmissionSamplerSize:{value:new se},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new qt},attenuationDistance:{value:0},attenuationColor:{value:new Nt(0)},specularColor:{value:new Nt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new qt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new qt},anisotropyVector:{value:new se},anisotropyMap:{value:null},anisotropyMapTransform:{value:new qt}}]),vertexShader:Jt.meshphysical_vert,fragmentShader:Jt.meshphysical_frag};const mr={r:0,b:0,g:0},pm=new me,Fh=new qt;Fh.set(-1,0,0,0,1,0,0,0,1);function mm(s,t,e,n,i,r){const a=new Nt(0);let o=i===!0?0:1,l,c,h=null,d=0,u=null;function m(M){let b=M.isScene===!0?M.background:null;if(b&&b.isTexture){const E=M.backgroundBlurriness>0;b=t.get(b,E)}return b}function g(M){let b=!1;const E=m(M);E===null?p(a,o):E&&E.isColor&&(p(E,1),b=!0);const w=s.xr.getEnvironmentBlendMode();w==="additive"?e.buffers.color.setClear(0,0,0,1,r):w==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(s.autoClear||b)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function x(M,b){const E=m(b);E&&E.isCubeTexture?(c===void 0&&(c=new Fe(new fi(1,1,1),new di({name:"BackgroundCubeMaterial",uniforms:as(yn.backgroundCube.uniforms),vertexShader:yn.backgroundCube.vertexShader,fragmentShader:yn.backgroundCube.fragmentShader,side:qe,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(w,A,_){this.matrixWorld.copyPosition(_.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=E,c.material.uniforms.backgroundBlurriness.value=b.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(pm.makeRotationFromEuler(b.backgroundRotation)).transpose(),E.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Fh),c.material.toneMapped=ie.getTransfer(E.colorSpace)!==ue,(h!==E||d!==E.version||u!==s.toneMapping)&&(c.material.needsUpdate=!0,h=E,d=E.version,u=s.toneMapping),c.layers.enableAll(),M.unshift(c,c.geometry,c.material,0,0,null)):E&&E.isTexture&&(l===void 0&&(l=new Fe(new hs(2,2),new di({name:"BackgroundMaterial",uniforms:as(yn.background.uniforms),vertexShader:yn.background.vertexShader,fragmentShader:yn.background.fragmentShader,side:Ai,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=E,l.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,l.material.toneMapped=ie.getTransfer(E.colorSpace)!==ue,E.matrixAutoUpdate===!0&&E.updateMatrix(),l.material.uniforms.uvTransform.value.copy(E.matrix),(h!==E||d!==E.version||u!==s.toneMapping)&&(l.material.needsUpdate=!0,h=E,d=E.version,u=s.toneMapping),l.layers.enableAll(),M.unshift(l,l.geometry,l.material,0,0,null))}function p(M,b){M.getRGB(mr,Ch(s)),e.buffers.color.setClear(mr.r,mr.g,mr.b,b,r)}function f(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(M,b=1){a.set(M),o=b,p(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(M){o=M,p(a,o)},render:g,addToRenderList:x,dispose:f}}function gm(s,t){const e=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=u(null);let r=i,a=!1;function o(L,U,G,D,H){let Y=!1;const F=d(L,D,G,U);r!==F&&(r=F,c(r.object)),Y=m(L,D,G,H),Y&&g(L,D,G,H),H!==null&&t.update(H,s.ELEMENT_ARRAY_BUFFER),(Y||a)&&(a=!1,E(L,U,G,D),H!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.get(H).buffer))}function l(){return s.createVertexArray()}function c(L){return s.bindVertexArray(L)}function h(L){return s.deleteVertexArray(L)}function d(L,U,G,D){const H=D.wireframe===!0;let Y=n[U.id];Y===void 0&&(Y={},n[U.id]=Y);const F=L.isInstancedMesh===!0?L.id:0;let tt=Y[F];tt===void 0&&(tt={},Y[F]=tt);let V=tt[G.id];V===void 0&&(V={},tt[G.id]=V);let j=V[H];return j===void 0&&(j=u(l()),V[H]=j),j}function u(L){const U=[],G=[],D=[];for(let H=0;H<e;H++)U[H]=0,G[H]=0,D[H]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:U,enabledAttributes:G,attributeDivisors:D,object:L,attributes:{},index:null}}function m(L,U,G,D){const H=r.attributes,Y=U.attributes;let F=0;const tt=G.getAttributes();for(const V in tt)if(tt[V].location>=0){const et=H[V];let Tt=Y[V];if(Tt===void 0&&(V==="instanceMatrix"&&L.instanceMatrix&&(Tt=L.instanceMatrix),V==="instanceColor"&&L.instanceColor&&(Tt=L.instanceColor)),et===void 0||et.attribute!==Tt||Tt&&et.data!==Tt.data)return!0;F++}return r.attributesNum!==F||r.index!==D}function g(L,U,G,D){const H={},Y=U.attributes;let F=0;const tt=G.getAttributes();for(const V in tt)if(tt[V].location>=0){let et=Y[V];et===void 0&&(V==="instanceMatrix"&&L.instanceMatrix&&(et=L.instanceMatrix),V==="instanceColor"&&L.instanceColor&&(et=L.instanceColor));const Tt={};Tt.attribute=et,et&&et.data&&(Tt.data=et.data),H[V]=Tt,F++}r.attributes=H,r.attributesNum=F,r.index=D}function x(){const L=r.newAttributes;for(let U=0,G=L.length;U<G;U++)L[U]=0}function p(L){f(L,0)}function f(L,U){const G=r.newAttributes,D=r.enabledAttributes,H=r.attributeDivisors;G[L]=1,D[L]===0&&(s.enableVertexAttribArray(L),D[L]=1),H[L]!==U&&(s.vertexAttribDivisor(L,U),H[L]=U)}function M(){const L=r.newAttributes,U=r.enabledAttributes;for(let G=0,D=U.length;G<D;G++)U[G]!==L[G]&&(s.disableVertexAttribArray(G),U[G]=0)}function b(L,U,G,D,H,Y,F){F===!0?s.vertexAttribIPointer(L,U,G,H,Y):s.vertexAttribPointer(L,U,G,D,H,Y)}function E(L,U,G,D){x();const H=D.attributes,Y=G.getAttributes(),F=U.defaultAttributeValues;for(const tt in Y){const V=Y[tt];if(V.location>=0){let j=H[tt];if(j===void 0&&(tt==="instanceMatrix"&&L.instanceMatrix&&(j=L.instanceMatrix),tt==="instanceColor"&&L.instanceColor&&(j=L.instanceColor)),j!==void 0){const et=j.normalized,Tt=j.itemSize,Ot=t.get(j);if(Ot===void 0)continue;const q=Ot.buffer,_t=Ot.type,At=Ot.bytesPerElement,It=_t===s.INT||_t===s.UNSIGNED_INT||j.gpuType===Oo;if(j.isInterleavedBufferAttribute){const Mt=j.data,Wt=Mt.isInterleavedBuffer===!0?Mt.stride:Mt.itemSize,jt=j.offset;if(Mt.isInstancedInterleavedBuffer||Mt.isInstancedBufferAttribute){for(let Bt=0;Bt<V.locationSize;Bt++)f(V.location+Bt,Mt.meshPerAttribute);L.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=Mt.meshPerAttribute*Mt.count)}else for(let Bt=0;Bt<V.locationSize;Bt++)p(V.location+Bt);s.bindBuffer(s.ARRAY_BUFFER,q);for(let Bt=0;Bt<V.locationSize;Bt++)b(V.location+Bt,Tt/V.locationSize,_t,et,Wt*At,(jt+Tt/V.locationSize*Bt)*At,It)}else{if(j.isInstancedBufferAttribute){for(let Mt=0;Mt<V.locationSize;Mt++)f(V.location+Mt,j.meshPerAttribute);L.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let Mt=0;Mt<V.locationSize;Mt++)p(V.location+Mt);s.bindBuffer(s.ARRAY_BUFFER,q);for(let Mt=0;Mt<V.locationSize;Mt++)b(V.location+Mt,Tt/V.locationSize,_t,et,Tt*At,Tt/V.locationSize*Mt*At,It)}}else if(F!==void 0){const et=F[tt];if(et!==void 0)switch(et.length){case 2:s.vertexAttrib2fv(V.location,et);break;case 3:s.vertexAttrib3fv(V.location,et);break;case 4:s.vertexAttrib4fv(V.location,et);break;default:s.vertexAttrib1fv(V.location,et)}}}}M()}function w(){N();for(const L in n){const U=n[L];for(const G in U){const D=U[G];for(const H in D){const Y=D[H];for(const F in Y)h(Y[F].object),delete Y[F];delete D[H]}}delete n[L]}}function A(L){if(n[L.id]===void 0)return;const U=n[L.id];for(const G in U){const D=U[G];for(const H in D){const Y=D[H];for(const F in Y)h(Y[F].object),delete Y[F];delete D[H]}}delete n[L.id]}function _(L){for(const U in n){const G=n[U];for(const D in G){const H=G[D];if(H[L.id]===void 0)continue;const Y=H[L.id];for(const F in Y)h(Y[F].object),delete Y[F];delete H[L.id]}}}function y(L){for(const U in n){const G=n[U],D=L.isInstancedMesh===!0?L.id:0,H=G[D];if(H!==void 0){for(const Y in H){const F=H[Y];for(const tt in F)h(F[tt].object),delete F[tt];delete H[Y]}delete G[D],Object.keys(G).length===0&&delete n[U]}}}function N(){R(),a=!0,r!==i&&(r=i,c(r.object))}function R(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:o,reset:N,resetDefaultState:R,dispose:w,releaseStatesOfGeometry:A,releaseStatesOfObject:y,releaseStatesOfProgram:_,initAttributes:x,enableAttribute:p,disableUnusedAttributes:M}}function _m(s,t,e){let n;function i(l){n=l}function r(l,c){s.drawArrays(n,l,c),e.update(c,n,1)}function a(l,c,h){h!==0&&(s.drawArraysInstanced(n,l,c,h),e.update(c,n,h))}function o(l,c,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let u=0;for(let m=0;m<h;m++)u+=c[m];e.update(u,n,1)}this.setMode=i,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function xm(s,t,e,n){let i;function r(){if(i!==void 0)return i;if(t.has("EXT_texture_filter_anisotropic")===!0){const _=t.get("EXT_texture_filter_anisotropic");i=s.getParameter(_.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function a(_){return!(_!==bn&&n.convert(_)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(_){const y=_===Rn&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(_!==tn&&_!==mn&&!y&&n.convert(_)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE))}function l(_){if(_==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";_="mediump"}return _==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp";const h=l(c);h!==c&&(Vt("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const d=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),u=e.logarithmicDepthBuffer===!0&&d===!1;e.reversedDepthBuffer===!0&&d===!1&&Vt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&d===!0&&Vt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");const m=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),g=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=s.getParameter(s.MAX_TEXTURE_SIZE),p=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),f=s.getParameter(s.MAX_VERTEX_ATTRIBS),M=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),b=s.getParameter(s.MAX_VARYING_VECTORS),E=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),w=s.getParameter(s.MAX_SAMPLES),A=s.getParameter(s.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:u,reversedDepthBuffer:d,maxTextures:m,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:p,maxAttributes:f,maxVertexUniforms:M,maxVaryings:b,maxFragmentUniforms:E,maxSamples:w,samples:A}}function vm(s){const t=this;let e=null,n=0,i=!1,r=!1;const a=new si,o=new qt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,u){const m=d.length!==0||u||n!==0||i;return i=u,n=d.length,m},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,u){e=h(d,u,0)},this.setState=function(d,u,m){const g=d.clippingPlanes,x=d.clipIntersection,p=d.clipShadows,f=s.get(d);if(!i||g===null||g.length===0||r&&!p)r?h(null):c();else{const M=r?0:n,b=M*4;let E=f.clippingState||null;l.value=E,E=h(g,u,b,m);for(let w=0;w!==b;++w)E[w]=e[w];f.clippingState=E,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=M}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(d,u,m,g){const x=d!==null?d.length:0;let p=null;if(x!==0){if(p=l.value,g!==!0||p===null){const f=m+x*4,M=u.matrixWorldInverse;o.getNormalMatrix(M),(p===null||p.length<f)&&(p=new Float32Array(f));for(let b=0,E=m;b!==x;++b,E+=4)a.copy(d[b]).applyMatrix4(M,o),a.normal.toArray(p,E),p[E+3]=a.constant}l.value=p,l.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,p}}class Jo extends wn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;const n={width:t,height:t,depth:1},i=[n,n,n,n,n,n];this.texture=new wh(i),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},i=new fi(5,5,5),r=new di({name:"CubemapFromEquirect",uniforms:as(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:qe,blending:es});r.uniforms.tEquirect.value=e;const a=new Fe(i,r),o=e.minFilter;return e.minFilter===kn&&(e.minFilter=Ye),new Po(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e=!0,n=!0,i=!0){const r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,i);t.setRenderTarget(r)}}const Gl=256,Mm=3,Sm=20,Oh=256,Bh=16,ym=3,Em=new O,bm=new Nt;class Gs{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Po(1,10,null),this._boxMesh=new Fe(new fi(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,n=.1,i=100,r={}){const{size:a=256,position:o=Em}=r,l=this._renderer;this._setSize(a);const c=this._allocateTarget(),h=this._getSourceTarget(!0);e>0&&(h.texture.mipmapsAutoUpdate=!1);const d=l.autoClear,u=l.autoClearColor,m=l.autoClearDepth,g=l.autoClearStencil,x=t.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,x===null&&(t.background=l.getClearColor(bm));const p=new Po(n,i,h);return p.position.copy(o),p.update(l,t),l.autoClear=d,l.autoClearColor=u,l.autoClearDepth=m,l.autoClearStencil=g,t.background=x,e>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,e)),this._applyPMREM(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Wl(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Vl(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(Gl,Zu(t))}_fromTexture(t,e){t.mapping===is||t.mapping===Fs?this._setSize(t.image.length===0?Gl:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);const n=e||this._allocateTarget();return this._textureToCubemap(t),this._applyPMREM(n),n}_allocateTarget(){const t=this._cubeSize,e=Hl(t,!1,!1),n=Math.log2(t)-Mm;for(let i=0;i<=n;i++)e.texture.mipmaps.push({width:t>>i,height:t>>i});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){const e=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==e||t&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Hl(e,!0,t)),this._sourceTarget}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(t,e,n){const i=this._boxMesh,r=this._cubeCamera;i.material=n,r.renderTarget=t,r.activeMipmapLevel=e;const a=t.width>>e;t.viewport.set(0,0,a,a),r.update(this._renderer,i),t.viewport.set(0,0,t.width,t.height)}_textureToCubemap(t){let e;t.mapping===is||t.mapping===Fs?(this._cubemapMaterial===null&&(this._cubemapMaterial=Wl()),e=this._cubemapMaterial,e.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Vl()),e=this._equirectMaterial),e.uniforms.envMap.value=t,this._renderCube(this._getSourceTarget(),0,e)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=wm(),this._integrationMaterial=Tm());const e=this._cubeSize,n=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;const r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/Bh);for(let a=0;a<=n;a++){const o=Gs.lodToRoughness(a,n);if(a>n-ym)r.roughness.value=o,this._renderCube(t,a,this._integrationMaterial);else{const l=o>0?Math.log2(e)+.5*Math.log2(6/(Oh*Math.pow(o,4)))+.5:0;i.roughness.value=o,i.lodBias.value=l,this._renderCube(t,a,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=Am());const n=this._blurMaterial,i=n.uniforms,r=this._sourceTarget;i.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,i.envMap.value=r.texture,this._renderCube(t,0,n),i.envMap.value=t.texture,this._renderCube(r,0,n)}}function Hl(s,t,e){return new Jo(s,{minFilter:kn,generateMipmaps:t,type:Rn,colorSpace:Hr,depthBuffer:e})}function Vs(s,t,e){return new di({name:s,uniforms:t,vertexShader:Jt.cube_vert,fragmentShader:e,side:qe,blending:es,depthTest:!1,depthWrite:!1})}function wm(){return Vs("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Oh}u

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
	`)}function Tm(){return Vs("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Bh}},`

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
	`)}function Am(){return Vs("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Sm}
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
	`)}function Vl(){return Vs("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function Wl(){return Vs("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Rm(s){let t=new WeakMap,e=new WeakMap,n=null;function i(u,m=!1){return u==null?null:m?a(u):r(u)}function r(u){if(u&&u.isTexture){const m=u.mapping;if(m===ta||m===ea)if(t.has(u)){const g=t.get(u).texture;return o(g,u.mapping)}else{const g=u.image;if(g&&g.height>0){const x=new Jo(g.height);return x.fromEquirectangularTexture(s,u),t.set(u,x),u.addEventListener("dispose",c),o(x.texture,u.mapping)}else return null}}return u}function a(u){if(u&&u.isTexture&&u.isPMREMTexture!==!0){const m=u.mapping,g=m===ta||m===ea,x=m===is||m===Fs;if(g||x){let p=e.get(u);const f=p!==void 0?p.texture.pmremVersion:0;if(u.isRenderTargetTexture&&u.pmremVersion!==f)return n===null&&(n=new Gs(s)),p=g?n.fromEquirectangular(u,p):n.fromCubemap(u,p),p.texture.pmremVersion=u.pmremVersion,e.set(u,p),p.texture;if(p!==void 0)return p.texture;{const M=u.image;return g&&M&&M.height>0||x&&M&&l(M)?(n===null&&(n=new Gs(s)),p=g?n.fromEquirectangular(u):n.fromCubemap(u),p.texture.pmremVersion=u.pmremVersion,e.set(u,p),u.addEventListener("dispose",h),p.texture):null}}}return u}function o(u,m){return m===ta?u.mapping=is:m===ea&&(u.mapping=Fs),u}function l(u){let m=0;const g=6;for(let x=0;x<g;x++)u[x]!==void 0&&m++;return m===g}function c(u){const m=u.target;m.removeEventListener("dispose",c);const g=t.get(m);g!==void 0&&(t.delete(m),g.dispose())}function h(u){const m=u.target;m.removeEventListener("dispose",h);const g=e.get(m);g!==void 0&&(e.delete(m),g.dispose())}function d(){t=new WeakMap,e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:d}}function Cm(s){const t={};function e(n){if(t[n]!==void 0)return t[n];const i=s.getExtension(n);return t[n]=i,i}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){const i=e(n);return i===null&&Nr("WebGLRenderer: "+n+" extension not supported."),i}}}function Pm(s,t,e,n){const i={},r=new WeakMap,a=new FinalizationRegistry(g=>delete i[g]);function o(g){l(g.target)}function l(g){g.index!==null&&t.remove(g.index);for(const p in g.attributes)t.remove(g.attributes[p]);g.removeEventListener("dispose",o),delete i[g.id],a.unregister(g);const x=r.get(g);x&&(t.remove(x),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,e.memory.geometries--}function c(g,x){return i[x.id]!==void 0||(x.addEventListener("dispose",o),i[x.id]=new WeakRef(x),a.register(x,x.id,x),e.memory.geometries++),x}function h(g){const x=g.attributes;for(const p in x)t.update(x[p],s.ARRAY_BUFFER)}function d(g){const x=g.index,p=g.attributes.position;let f=0;if(p===void 0)return;const M=x!==null?x.array.length:p.array.length/3-1,b=p.count>=65535?Zo:Ko,E=new b(Math.ceil(M/3)*6,1),w=E.array;if(x!==null){const _=x.array;f=x.version;for(let y=0,N=0;y<M;y+=3){const R=_[y+0],L=_[y+1],U=_[y+2];w[N++]=R,w[N++]=L,w[N++]=L,w[N++]=U,w[N++]=U,w[N++]=R}}else{f=p.version;for(let _=0,y=0;_<M;_+=3){const N=_+0,R=_+1,L=_+2;w[y++]=N,w[y++]=R,w[y++]=R,w[y++]=L,w[y++]=L,w[y++]=N}}E.version=f;const A=r.get(g);A&&t.remove(A),r.set(g,E)}function u(g){const x=r.get(g);if(x){const p=g.index;p!==null&&x.version<p.version&&d(g)}else d(g);return r.get(g)}function m(){for(const g in i){const x=i[g].deref();x!==void 0&&l(x)}}return{get:c,update:h,getWireframeAttribute:u,dispose:m}}function Lm(s,t,e){let n;function i(d){n=d}let r,a;function o(d){r=d.type,a=d.bytesPerElement}function l(d,u){s.drawElements(n,u,r,d*a),e.update(u,n,1)}function c(d,u,m){m!==0&&(s.drawElementsInstanced(n,u,r,d*a,m),e.update(u,n,m))}function h(d,u,m){if(m===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,u,0,r,d,0,m);let x=0;for(let p=0;p<m;p++)x+=u[p];e.update(x,n,1)}this.setMode=i,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function Dm(s){const t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case s.TRIANGLES:e.triangles+=o*(r/3);break;case s.LINES:e.lines+=o*(r/2);break;case s.LINE_STRIP:e.lines+=o*(r-1);break;case s.LINE_LOOP:e.lines+=o*r;break;case s.POINTS:e.points+=o*r;break;default:ce("WebGLInfo: Unknown draw mode:",a);break}}function i(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:i,update:n}}function Im(s,t,e){const n=new WeakMap,i=new Me;function r(a,o,l){const c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,d=h!==void 0?h.length:0;let u=n.get(o);if(u===void 0||u.count!==d){let R=function(){y.dispose(),n.delete(o),o.removeEventListener("dispose",R)};var m=R;u!==void 0&&u.texture.dispose();const g=o.morphAttributes.position!==void 0,x=o.morphAttributes.normal!==void 0,p=o.morphAttributes.color!==void 0,f=o.morphAttributes.position||[],M=o.morphAttributes.normal||[],b=o.morphAttributes.color||[];let E=0;g===!0&&(E=1),x===!0&&(E=2),p===!0&&(E=3);let w=o.attributes.position.count*E,A=1;w>t.maxTextureSize&&(A=Math.ceil(w/t.maxTextureSize),w=t.maxTextureSize);const _=new Float32Array(w*A*4*d),y=new Mh(_,w,A,d);y.type=mn,y.needsUpdate=!0;const N=E*4;for(let L=0;L<d;L++){const U=f[L],G=M[L],D=b[L],H=w*A*4*L;for(let Y=0;Y<U.count;Y++){const F=Y*N;g===!0&&(i.fromBufferAttribute(U,Y),_[H+F+0]=i.x,_[H+F+1]=i.y,_[H+F+2]=i.z,_[H+F+3]=0),x===!0&&(i.fromBufferAttribute(G,Y),_[H+F+4]=i.x,_[H+F+5]=i.y,_[H+F+6]=i.z,_[H+F+7]=0),p===!0&&(i.fromBufferAttribute(D,Y),_[H+F+8]=i.x,_[H+F+9]=i.y,_[H+F+10]=i.z,_[H+F+11]=D.itemSize===4?i.w:1)}}u={count:d,texture:y,size:new se(w,A)},n.set(o,u),o.addEventListener("dispose",R)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",a.morphTexture,e);else{let g=0;for(let p=0;p<c.length;p++)g+=c[p];const x=o.morphTargetsRelative?1:1-g;l.getUniforms().setValue(s,"morphTargetBaseInfluence",x),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",u.texture,e),l.getUniforms().setValue(s,"morphTargetsTextureSize",u.size)}return{update:r}}function Nm(s,t,e,n,i){let r=new WeakMap;function a(c){const h=i.render.frame,d=c.geometry,u=t.get(c,d);if(r.get(u)!==h&&(t.update(u),r.set(u,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(e.update(c.instanceMatrix,s.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,s.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){const m=c.skeleton;r.get(m)!==h&&(m.update(),r.set(m,h))}return u}function o(){r=new WeakMap}function l(c){const h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),e.remove(h.instanceMatrix),h.instanceColor!==null&&e.remove(h.instanceColor)}return{update:a,dispose:o}}const Um={[ih]:"LINEAR_TONE_MAPPING",[sh]:"REINHARD_TONE_MAPPING",[rh]:"CINEON_TONE_MAPPING",[ah]:"ACES_FILMIC_TONE_MAPPING",[lh]:"AGX_TONE_MAPPING",[Fo]:"NEUTRAL_TONE_MAPPING",[oh]:"CUSTOM_TONE_MAPPING"};function Fm(s,t,e,n,i,r){const a=new wn(t,e,{type:s,depthBuffer:i,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1});let o=null,l=null,c=null;const h=new nn;h.setAttribute("position",new Ee([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Ee([0,2,0,0,2,0],2));const d=new Td({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),u=new Fe(h,d),m=new Ih(-1,1,1,-1,0,1);let g=null,x=null,p=!1,f,M=null,b=[],E=!1;this.setSize=function(w,A){a.setSize(w,A),o!==null&&o.setSize(w,A),l!==null&&l.setSize(w,A);for(let _=0;_<b.length;_++){const y=b[_];y.setSize&&y.setSize(w,A)}},this.setEffects=function(w){b=w,E=b.length>0&&b[0].isRenderPass===!0;const A=a.width,_=a.height;b.length>0&&o===null&&(o=new wn(A,_,{type:Rn,depthBuffer:!1,stencilBuffer:!1}),l=new wn(A,_,{type:Rn,depthBuffer:!1,stencilBuffer:!1}));const y=i===!0&&b.some(N=>N.needsDepthTexture===!0);y!==(a.depthTexture!==null)&&(y===!0&&c===null&&(c=new rs(A,_),r===!0&&(c.format=oi,c.type=ss)),a.dispose(),a.depthTexture=y?c:null,a.resolveDepthBuffer=y,a.storeMultisampledDepthBuffer=y);for(let N=0;N<b.length;N++){const R=b[N];R.setSize&&R.setSize(A,_),y&&R.needsDepthTexture===!0&&R.setDepthTexture&&R.setDepthTexture(c)}},this.begin=function(w,A){if(p||w.toneMapping===Hn&&b.length===0)return!1;if(M=A,A!==null){const _=A.width,y=A.height;(a.width!==_||a.height!==y)&&this.setSize(_,y)}return E===!1&&w.setRenderTarget(a),f=w.toneMapping,w.toneMapping=Hn,!0},this.hasRenderPass=function(){return E},this.end=function(w,A){w.toneMapping=f,p=!0;let _=a,y=o;for(let N=0;N<b.length;N++){const R=b[N];R.enabled!==!1&&(R.render(w,y,_,A),R.needsSwap!==!1&&(_=y,y=y===o?l:o))}if(g!==w.outputColorSpace||x!==w.toneMapping){g=w.outputColorSpace,x=w.toneMapping,d.defines={},ie.getTransfer(g)===ue&&(d.defines.SRGB_TRANSFER="");const N=Um[x];N&&(d.defines[N]=""),d.needsUpdate=!0}d.uniforms.tDiffuse.value=_.texture,w.setRenderTarget(M),w.render(u,m),M=null,p=!1},this.isCompositing=function(){return p},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),h.dispose(),d.dispose()}}const zh=new He,kh=new rs(1,1),Gh=new Ah(1),Hh=new Mh,Vh=new sd,Wh=new wh,Xl=[],Yl=[],ql=new Float32Array(16),Kl=new Float32Array(9),Zl=new Float32Array(4);function us(s,t,e){const n=s[0];if(n<=0||n>0)return s;const i=t*e;let r=Xl[i];if(r===void 0&&(r=new Float32Array(i),Xl[i]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,s[a].toArray(r,o)}return r}function Te(s,t){if(s.length!==t.length)return!1;for(let e=0,n=s.length;e<n;e++)if(s[e]!==t[e])return!1;return!0}function Ae(s,t){for(let e=0,n=t.length;e<n;e++)s[e]=t[e]}function Zr(s,t){let e=Yl[t];e===void 0&&(e=new Int32Array(t),Yl[t]=e);for(let n=0;n!==t;++n)e[n]=s.allocateTextureUnit();return e}function Om(s,t){const e=this.cache;e[0]!==t&&(s.uniform1f(this.addr,t),e[0]=t)}function Bm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Te(e,t))return;s.uniform2fv(this.addr,t),Ae(e,t)}}function zm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(s.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Te(e,t))return;s.uniform3fv(this.addr,t),Ae(e,t)}}function km(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Te(e,t))return;s.uniform4fv(this.addr,t),Ae(e,t)}}function Gm(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Te(e,t))return;s.uniformMatrix2fv(this.addr,!1,t),Ae(e,t)}else{if(Te(e,n))return;Zl.set(n),s.uniformMatrix2fv(this.addr,!1,Zl),Ae(e,n)}}function Hm(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Te(e,t))return;s.uniformMatrix3fv(this.addr,!1,t),Ae(e,t)}else{if(Te(e,n))return;Kl.set(n),s.uniformMatrix3fv(this.addr,!1,Kl),Ae(e,n)}}function Vm(s,t){const e=this.cache,n=t.elements;if(n===void 0){if(Te(e,t))return;s.uniformMatrix4fv(this.addr,!1,t),Ae(e,t)}else{if(Te(e,n))return;ql.set(n),s.uniformMatrix4fv(this.addr,!1,ql),Ae(e,n)}}function Wm(s,t){const e=this.cache;e[0]!==t&&(s.uniform1i(this.addr,t),e[0]=t)}function Xm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Te(e,t))return;s.uniform2iv(this.addr,t),Ae(e,t)}}function Ym(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Te(e,t))return;s.uniform3iv(this.addr,t),Ae(e,t)}}function qm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Te(e,t))return;s.uniform4iv(this.addr,t),Ae(e,t)}}function Km(s,t){const e=this.cache;e[0]!==t&&(s.uniform1ui(this.addr,t),e[0]=t)}function Zm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Te(e,t))return;s.uniform2uiv(this.addr,t),Ae(e,t)}}function $m(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Te(e,t))return;s.uniform3uiv(this.addr,t),Ae(e,t)}}function Jm(s,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Te(e,t))return;s.uniform4uiv(this.addr,t),Ae(e,t)}}function $r(s){return s.version===0&&(s.compareFunction=xh,s.needsUpdate=!0),s}function Qm(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?r=$r(kh):r=zh,e.setTexture2D(t||r,i)}function jm(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture3D(t||Vh,i)}function t0(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_CUBE_SHADOW?r=$r(Gh):r=Wh,e.setTextureCube(t||r,i)}function e0(s,t,e){const n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture2DArray(t||Hh,i)}function n0(s){switch(s){case 5126:return Om;case 35664:return Bm;case 35665:return zm;case 35666:return km;case 35674:return Gm;case 35675:return Hm;case 35676:return Vm;case 5124:case 35670:return Wm;case 35667:case 35671:return Xm;case 35668:case 35672:return Ym;case 35669:case 35673:return qm;case 5125:return Km;case 36294:return Zm;case 36295:return $m;case 36296:return Jm;case 35678:case 36198:case 36298:case 36306:case 35682:return Qm;case 35679:case 36299:case 36307:return jm;case 35680:case 36300:case 36308:case 36293:return t0;case 36289:case 36303:case 36311:case 36292:return e0}}function i0(s,t){s.uniform1fv(this.addr,t)}function s0(s,t){const e=us(t,this.size,2);s.uniform2fv(this.addr,e)}function r0(s,t){const e=us(t,this.size,3);s.uniform3fv(this.addr,e)}function a0(s,t){const e=us(t,this.size,4);s.uniform4fv(this.addr,e)}function o0(s,t){const e=us(t,this.size,4);s.uniformMatrix2fv(this.addr,!1,e)}function l0(s,t){const e=us(t,this.size,9);s.uniformMatrix3fv(this.addr,!1,e)}function c0(s,t){const e=us(t,this.size,16);s.uniformMatrix4fv(this.addr,!1,e)}function h0(s,t){s.uniform1iv(this.addr,t)}function u0(s,t){s.uniform2iv(this.addr,t)}function d0(s,t){s.uniform3iv(this.addr,t)}function f0(s,t){s.uniform4iv(this.addr,t)}function p0(s,t){s.uniform1uiv(this.addr,t)}function m0(s,t){s.uniform2uiv(this.addr,t)}function g0(s,t){s.uniform3uiv(this.addr,t)}function _0(s,t){s.uniform4uiv(this.addr,t)}function x0(s,t,e){const n=this.cache,i=t.length,r=Zr(e,i);Te(n,r)||(s.uniform1iv(this.addr,r),Ae(n,r));let a;this.type===s.SAMPLER_2D_SHADOW?a=$r(kh):a=zh;for(let o=0;o!==i;++o)e.setTexture2D(t[o]||a,r[o])}function v0(s,t,e){const n=this.cache,i=t.length,r=Zr(e,i);Te(n,r)||(s.uniform1iv(this.addr,r),Ae(n,r));for(let a=0;a!==i;++a)e.setTexture3D(t[a]||Vh,r[a])}function M0(s,t,e){const n=this.cache,i=t.length,r=Zr(e,i);Te(n,r)||(s.uniform1iv(this.addr,r),Ae(n,r));let a;this.type===s.SAMPLER_CUBE_SHADOW?a=$r(Gh):a=Wh;for(let o=0;o!==i;++o)e.setTextureCube(t[o]||a,r[o])}function S0(s,t,e){const n=this.cache,i=t.length,r=Zr(e,i);Te(n,r)||(s.uniform1iv(this.addr,r),Ae(n,r));for(let a=0;a!==i;++a)e.setTexture2DArray(t[a]||Hh,r[a])}function y0(s){switch(s){case 5126:return i0;case 35664:return s0;case 35665:return r0;case 35666:return a0;case 35674:return o0;case 35675:return l0;case 35676:return c0;case 5124:case 35670:return h0;case 35667:case 35671:return u0;case 35668:case 35672:return d0;case 35669:case 35673:return f0;case 5125:return p0;case 36294:return m0;case 36295:return g0;case 36296:return _0;case 35678:case 36198:case 36298:case 36306:case 35682:return x0;case 35679:case 36299:case 36307:return v0;case 35680:case 36300:case 36308:case 36293:return M0;case 36289:case 36303:case 36311:case 36292:return S0}}class E0{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=n0(e.type)}}class b0{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=y0(e.type)}}class w0{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){const i=this.seq;for(let r=0,a=i.length;r!==a;++r){const o=i[r];o.setValue(t,e[o.id],n)}}}const Ta=/(\w+)(\])?(\[|\.)?/g;function $l(s,t){s.seq.push(t),s.map[t.id]=t}function T0(s,t,e){const n=s.name,i=n.length;for(Ta.lastIndex=0;;){const r=Ta.exec(n),a=Ta.lastIndex;let o=r[1];const l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===i){$l(e,c===void 0?new E0(o,s,t):new b0(o,s,t));break}else{let d=e.map[o];d===void 0&&(d=new w0(o),$l(e,d)),e=d}}}class Or{constructor(t,e){this.seq=[],this.map={};const n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){const o=t.getActiveUniform(e,a),l=t.getUniformLocation(e,o.name);T0(o,l,this)}const i=[],r=[];for(const a of this.seq)a.type===t.SAMPLER_2D_SHADOW||a.type===t.SAMPLER_CUBE_SHADOW||a.type===t.SAMPLER_2D_ARRAY_SHADOW?i.push(a):r.push(a);i.length>0&&(this.seq=i.concat(r))}setValue(t,e,n,i){const r=this.map[e];r!==void 0&&r.setValue(t,n,i)}setOptional(t,e,n){const i=e[n];i!==void 0&&this.setValue(t,n,i)}static upload(t,e,n,i){for(let r=0,a=e.length;r!==a;++r){const o=e[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,i)}}static seqWithValue(t,e){const n=[];for(let i=0,r=t.length;i!==r;++i){const a=t[i];a.id in e&&n.push(a)}return n}}function Jl(s,t,e){const n=s.createShader(t);return s.shaderSource(n,e),s.compileShader(n),n}const A0=37297;let R0=0;function C0(s,t){const e=s.split(`
`),n=[],i=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=i;a<r;a++){const o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}const Ql=new qt;function P0(s){ie._getMatrix(Ql,ie.workingColorSpace,s);const t=`mat3( ${Ql.elements.map(e=>e.toFixed(4))} )`;switch(ie.getTransfer(s)){case Vr:return[t,"LinearTransferOETF"];case ue:return[t,"sRGBTransferOETF"];default:return Vt("WebGLProgram: Unsupported color space: ",s),[t,"LinearTransferOETF"]}}function jl(s,t,e){const n=s.getShaderParameter(t,s.COMPILE_STATUS),r=(s.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";const a=/ERROR: 0:(\d+)/.exec(r);if(a){const o=parseInt(a[1]);return e.toUpperCase()+`

`+r+`

`+C0(s.getShaderSource(t),o)}else return r}function L0(s,t){const e=P0(t);return[`vec4 ${s}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}const D0={[ih]:"Linear",[sh]:"Reinhard",[rh]:"Cineon",[ah]:"ACESFilmic",[lh]:"AgX",[Fo]:"Neutral",[oh]:"Custom"};function I0(s,t){const e=D0[t];return e===void 0?(Vt("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+s+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+s+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}const gr=new O;function N0(){ie.getLuminanceCoefficients(gr);const s=gr.x.toFixed(4),t=gr.y.toFixed(4),e=gr.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function U0(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Cs).join(`
`)}function F0(s){const t=[];for(const e in s){const n=s[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function O0(s,t){const e={},n=s.getProgramParameter(t,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const r=s.getActiveAttrib(t,i),a=r.name;let o=1;r.type===s.FLOAT_MAT2&&(o=2),r.type===s.FLOAT_MAT3&&(o=3),r.type===s.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:s.getAttribLocation(t,a),locationSize:o}}return e}function Cs(s){return s!==""}function tc(s,t){const e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return s.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function ec(s,t){return s.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const B0=/^[ \t]*#include +<([\w\d./]+)>/gm;function Lo(s){return s.replace(B0,z0)}function z0(s,t){const e=Jt[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return Lo(e)}const k0=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function nc(s){return s.replace(k0,G0)}function G0(s,t,e,n){let i="";for(let r=parseInt(t);r<parseInt(e);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function ic(s){let t=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?t+=`
#define HIGH_PRECISION`:s.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}const H0={[Ps]:"SHADOWMAP_TYPE_PCF",[Rs]:"SHADOWMAP_TYPE_VSM"};function V0(s){return H0[s.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const W0={[Fs]:"ENVMAP_MODE_REFRACTION"};function X0(s){return s.envMap===!1?"ENVMAP_MODE_REFLECTION":W0[s.envMapMode]||"ENVMAP_MODE_REFLECTION"}const Y0={[Uo]:"ENVMAP_BLENDING_MULTIPLY",[Lu]:"ENVMAP_BLENDING_MIX",[Du]:"ENVMAP_BLENDING_ADD"};function q0(s){return s.envMap===!1?"ENVMAP_BLENDING_NONE":Y0[s.combine]||"ENVMAP_BLENDING_NONE"}function K0(s,t,e,n){const i=s.getContext(),r=e.defines;let a=e.vertexShader,o=e.fragmentShader;const l=V0(e),c=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=X0(e),d=q0(e),u=U0(e),m=F0(r),g=i.createProgram();let x,p,f=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(x=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(Cs).join(`
`),x.length>0&&(x+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(Cs).join(`
`),p.length>0&&(p+=`
`)):(x=[ic(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Cs).join(`
`),p=[ic(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+d:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Hn?"#define TONE_MAPPING":"",e.toneMapping!==Hn?Jt.tonemapping_pars_fragment:"",e.toneMapping!==Hn?I0("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Jt.colorspace_pars_fragment,L0("linearToOutputTexel",e.outputColorSpace),N0(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Cs).join(`
`)),a=Lo(a),a=tc(a,e),a=ec(a,e),o=Lo(o),o=tc(o,e),o=ec(o,e),a=nc(a),o=nc(o),e.isRawShaderMaterial!==!0&&(f=`#version 300 es
`,x=[u,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+x,p=["#define varying in",e.glslVersion===ml?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===ml?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);const M=f+x+a,b=f+p+o,E=Jl(i,i.VERTEX_SHADER,M),w=Jl(i,i.FRAGMENT_SHADER,b);i.attachShader(g,E),i.attachShader(g,w),e.index0AttributeName!==void 0?i.bindAttribLocation(g,0,e.index0AttributeName):e.hasPositionAttribute===!0&&i.bindAttribLocation(g,0,"position"),i.linkProgram(g);function A(R){if(s.debug.checkShaderErrors){const L=i.getProgramInfoLog(g)||"",U=i.getShaderInfoLog(E)||"",G=i.getShaderInfoLog(w)||"",D=L.trim(),H=U.trim(),Y=G.trim();let F=!0,tt=!0;if(i.getProgramParameter(g,i.LINK_STATUS)===!1)if(F=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,g,E,w);else{const V=jl(i,E,"vertex"),j=jl(i,w,"fragment");ce("WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(g,i.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+D+`
`+V+`
`+j)}else D!==""?Vt("WebGLProgram: Program Info Log:",D):(H===""||Y==="")&&(tt=!1);tt&&(R.diagnostics={runnable:F,programLog:D,vertexShader:{log:H,prefix:x},fragmentShader:{log:Y,prefix:p}})}i.deleteShader(E),i.deleteShader(w),_=new Or(i,g),y=O0(i,g)}let _;this.getUniforms=function(){return _===void 0&&A(this),_};let y;this.getAttributes=function(){return y===void 0&&A(this),y};let N=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return N===!1&&(N=i.getProgramParameter(g,A0)),N},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(g),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=R0++,this.cacheKey=t,this.usedTimes=1,this.program=g,this.vertexShader=E,this.fragmentShader=w,this}let Z0=0;class $0{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,n){const i=this._getShaderCacheForMaterial(t);return i.has(e)===!1&&(i.add(e),e.usedTimes++),i.has(n)===!1&&(i.add(n),n.usedTimes++),this}remove(t){const e=this.materialCache.get(t);for(const n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const e=this.materialCache;let n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){const e=this.shaderCache;let n=e.get(t);return n===void 0&&(n=new J0(t),e.set(t,n)),n}}class J0{constructor(t){this.id=Z0++,this.code=t,this.usedTimes=0}}function Q0(s){return s===Ci||s===zr||s===kr}function j0(s,t,e,n,i,r){const a=new Sh,o=new $0,l=new Set,c=[],h=new Map,d=n.logarithmicDepthBuffer,u={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function m(_){return l.add(_),_===0?"uv":`uv${_}`}function g(_,y,N,R,L,U){const G=R.fog,D=L.geometry,H=_.isMeshStandardMaterial||_.isMeshLambertMaterial||_.isMeshPhongMaterial?R.environment:null,Y=_.isMeshStandardMaterial||_.isMeshLambertMaterial&&!_.envMap||_.isMeshPhongMaterial&&!_.envMap,F=t.get(_.envMap||H,Y),tt=u[_.type];let V=n.precision;_.precision!==null&&(V=n.getMaxPrecision(_.precision),V!==_.precision&&Vt("WebGLProgram.getParameters:",_.precision,"not supported, using",V,"instead."));const j=D.morphAttributes.position||D.morphAttributes.normal||D.morphAttributes.color,et=j!==void 0?j.length:0;let Tt=0;D.morphAttributes.position!==void 0&&(Tt=1),D.morphAttributes.normal!==void 0&&(Tt=2),D.morphAttributes.color!==void 0&&(Tt=3);let Ot,q,_t,At;if(tt){const St=yn[tt];Ot=St.vertexShader,q=St.fragmentShader}else{Ot=_.vertexShader,q=_.fragmentShader;const St=o.getVertexShaderStage(_),he=o.getFragmentShaderStage(_);o.update(_,St,he),_t=St.id,At=he.id}const It=s.getRenderTarget(),Mt=s.state.buffers.depth.getReversed(),Wt=L.isInstancedMesh===!0,jt=L.isBatchedMesh===!0,Bt=!!_.map,Kt=!!_.matcap,oe=!!F,Qt=oe&&F.isPMREMTexture===!0,be=!!_.aoMap,xe=!!_.lightMap,nt=!!_.bumpMap&&_.wireframe===!1,ot=!!_.normalMap,xt=!!_.displacementMap,vt=!!_.emissiveMap,at=!!_.metalnessMap,bt=!!_.roughnessMap,kt=_.anisotropy>0,P=_.clearcoat>0,Xt=_.diffuseRoughness>0,Gt=_.dispersion>0,Ht=_.retroreflectivity>0,it=_.iridescence>0,re=_.sheen>0,wt=_.transmission>0,zt=kt&&!!_.anisotropyMap,T=P&&!!_.clearcoatMap,v=P&&!!_.clearcoatNormalMap,z=P&&!!_.clearcoatRoughnessMap,st=Xt&&!!_.diffuseRoughnessMap,Q=it&&!!_.iridescenceMap,ct=it&&!!_.iridescenceThicknessMap,mt=re&&!!_.sheenColorMap,K=re&&!!_.sheenRoughnessMap,Z=!!_.specularMap,ut=!!_.specularColorMap,C=!!_.specularIntensityMap,$=wt&&!!_.transmissionMap,X=wt&&!!_.thicknessMap,dt=!!_.gradientMap,lt=!!_.alphaMap,ht=_.alphaTest>0,Ut=!!_.alphaHash,$t=!!_.extensions;let rt=Hn;_.toneMapped&&(It===null||It.isXRRenderTarget===!0)&&(rt=s.toneMapping);const Ft=Qt?F.isCompressedCubeTexture?F.image[0].mipmaps:F.mipmaps:null,Zt={shaderID:tt,shaderType:_.type,shaderName:_.name,vertexShader:Ot,fragmentShader:q,defines:_.defines,customVertexShaderID:_t,customFragmentShaderID:At,isRawShaderMaterial:_.isRawShaderMaterial===!0,glslVersion:_.glslVersion,precision:V,batching:jt,batchingColor:jt&&L._colorsTexture!==null,instancing:Wt,instancingColor:Wt&&L.instanceColor!==null,instancingMorph:Wt&&L.morphTexture!==null,outputColorSpace:It===null?s.outputColorSpace:It.isXRRenderTarget===!0?It.texture.colorSpace:ie.workingColorSpace,alphaToCoverage:!!_.alphaToCoverage,map:Bt,matcap:Kt,envMap:oe,envMapMode:oe&&F.mapping,envMapPMREM:Qt,envMapMaxLod:Qt?Ft.length-1:null,envMapSize:Qt?Ft[0].width:null,aoMap:be,lightMap:xe,bumpMap:nt,normalMap:ot,displacementMap:xt,emissiveMap:vt,normalMapObjectSpace:ot&&_.normalMapType===Uu,normalMapTangentSpace:ot&&_.normalMapType===Gr,packedNormalMap:ot&&_.normalMapType===Gr&&Q0(_.normalMap.format),metalnessMap:at,roughnessMap:bt,anisotropy:kt,anisotropyMap:zt,clearcoat:P,clearcoatMap:T,clearcoatNormalMap:v,clearcoatRoughnessMap:z,diffuseRoughness:Xt,diffuseRoughnessMap:st,dispersion:Gt,retroreflection:Ht,iridescence:it,iridescenceMap:Q,iridescenceThicknessMap:ct,sheen:re,sheenColorMap:mt,sheenRoughnessMap:K,specularMap:Z,specularColorMap:ut,specularIntensityMap:C,transmission:wt,transmissionMap:$,thicknessMap:X,gradientMap:dt,opaque:_.transparent===!1&&_.blending===Ls&&_.alphaToCoverage===!1,alphaMap:lt,alphaTest:ht,alphaHash:Ut,combine:_.combine,mapUv:Bt&&m(_.map.channel),aoMapUv:be&&m(_.aoMap.channel),lightMapUv:xe&&m(_.lightMap.channel),bumpMapUv:nt&&m(_.bumpMap.channel),normalMapUv:ot&&m(_.normalMap.channel),displacementMapUv:xt&&m(_.displacementMap.channel),emissiveMapUv:vt&&m(_.emissiveMap.channel),metalnessMapUv:at&&m(_.metalnessMap.channel),roughnessMapUv:bt&&m(_.roughnessMap.channel),anisotropyMapUv:zt&&m(_.anisotropyMap.channel),clearcoatMapUv:T&&m(_.clearcoatMap.channel),clearcoatNormalMapUv:v&&m(_.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:z&&m(_.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:st&&m(_.diffuseRoughnessMap.channel),iridescenceMapUv:Q&&m(_.iridescenceMap.channel),iridescenceThicknessMapUv:ct&&m(_.iridescenceThicknessMap.channel),sheenColorMapUv:mt&&m(_.sheenColorMap.channel),sheenRoughnessMapUv:K&&m(_.sheenRoughnessMap.channel),specularMapUv:Z&&m(_.specularMap.channel),specularColorMapUv:ut&&m(_.specularColorMap.channel),specularIntensityMapUv:C&&m(_.specularIntensityMap.channel),transmissionMapUv:$&&m(_.transmissionMap.channel),thicknessMapUv:X&&m(_.thicknessMap.channel),alphaMapUv:lt&&m(_.alphaMap.channel),vertexTangents:!!D.attributes.tangent&&(ot||kt),vertexNormals:!!D.attributes.normal,vertexColors:_.vertexColors,vertexAlphas:_.vertexColors===!0&&!!D.attributes.color&&D.attributes.color.itemSize===4,pointsUvs:L.isPoints===!0&&!!D.attributes.uv&&(Bt||lt),fog:!!G,useFog:_.fog===!0,fogExp2:!!G&&G.isFogExp2,flatShading:_.wireframe===!1&&(_.flatShading===!0||D.attributes.normal===void 0&&ot===!1&&(_.isMeshLambertMaterial||_.isMeshPhongMaterial||_.isMeshStandardMaterial||_.isMeshPhysicalMaterial)),sizeAttenuation:_.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:Mt,skinning:L.isSkinnedMesh===!0,hasPositionAttribute:D.attributes.position!==void 0,morphTargets:D.morphAttributes.position!==void 0,morphNormals:D.morphAttributes.normal!==void 0,morphColors:D.morphAttributes.color!==void 0,morphTargetsCount:et,morphTextureStride:Tt,numSunLights:y.sun.length,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numSunLightShadows:y.sunShadowMap.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numLightProbeGrids:U.filter(St=>St.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:_.dithering,shadowMapEnabled:s.shadowMap.enabled&&N.length>0,shadowMapType:s.shadowMap.type,toneMapping:rt,decodeVideoTexture:Bt&&_.map.isVideoTexture===!0&&ie.getTransfer(_.map.colorSpace)===ue,decodeVideoTextureEmissive:vt&&_.emissiveMap.isVideoTexture===!0&&ie.getTransfer(_.emissiveMap.colorSpace)===ue,premultipliedAlpha:_.premultipliedAlpha,doubleSided:_.side===En,flipSided:_.side===qe,useDepthPacking:_.depthPacking>=0,depthPacking:_.depthPacking||0,index0AttributeName:_.index0AttributeName,extensionClipCullDistance:$t&&_.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:($t&&_.extensions.multiDraw===!0||jt)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:_.customProgramCacheKey()};return Zt.vertexUv1s=l.has(1),Zt.vertexUv2s=l.has(2),Zt.vertexUv3s=l.has(3),l.clear(),Zt}function x(_){const y=[];if(_.shaderID?y.push(_.shaderID):(y.push(_.customVertexShaderID),y.push(_.customFragmentShaderID)),_.defines!==void 0)for(const N in _.defines)y.push(N),y.push(_.defines[N]);return _.isRawShaderMaterial===!1&&(p(y,_),f(y,_),y.push(s.outputColorSpace)),y.push(_.customProgramCacheKey),y.join()}function p(_,y){_.push(y.precision),_.push(y.outputColorSpace),_.push(y.envMapMode),_.push(y.envMapPMREM),_.push(y.envMapMaxLod),_.push(y.envMapSize),_.push(y.mapUv),_.push(y.alphaMapUv),_.push(y.lightMapUv),_.push(y.aoMapUv),_.push(y.bumpMapUv),_.push(y.normalMapUv),_.push(y.displacementMapUv),_.push(y.emissiveMapUv),_.push(y.metalnessMapUv),_.push(y.roughnessMapUv),_.push(y.anisotropyMapUv),_.push(y.clearcoatMapUv),_.push(y.clearcoatNormalMapUv),_.push(y.clearcoatRoughnessMapUv),_.push(y.diffuseRoughnessMapUv),_.push(y.iridescenceMapUv),_.push(y.iridescenceThicknessMapUv),_.push(y.sheenColorMapUv),_.push(y.sheenRoughnessMapUv),_.push(y.specularMapUv),_.push(y.specularColorMapUv),_.push(y.specularIntensityMapUv),_.push(y.transmissionMapUv),_.push(y.thicknessMapUv),_.push(y.combine),_.push(y.fogExp2),_.push(y.sizeAttenuation),_.push(y.morphTargetsCount),_.push(y.numSunLights),_.push(y.numDirLights),_.push(y.numPointLights),_.push(y.numSpotLights),_.push(y.numSpotLightMaps),_.push(y.numHemiLights),_.push(y.numRectAreaLights),_.push(y.numSunLightShadows),_.push(y.numDirLightShadows),_.push(y.numPointLightShadows),_.push(y.numSpotLightShadows),_.push(y.numSpotLightShadowsWithMaps),_.push(y.numLightProbes),_.push(y.numLightProbeGrids),_.push(y.shadowMapType),_.push(y.toneMapping),_.push(y.numClippingPlanes),_.push(y.numClipIntersection),_.push(y.depthPacking)}function f(_,y){a.disableAll(),y.instancing&&a.enable(0),y.instancingColor&&a.enable(1),y.instancingMorph&&a.enable(2),y.matcap&&a.enable(3),y.envMap&&a.enable(4),y.normalMapObjectSpace&&a.enable(5),y.normalMapTangentSpace&&a.enable(6),y.clearcoat&&a.enable(7),y.iridescence&&a.enable(8),y.alphaTest&&a.enable(9),y.vertexColors&&a.enable(10),y.vertexAlphas&&a.enable(11),y.vertexUv1s&&a.enable(12),y.vertexUv2s&&a.enable(13),y.vertexUv3s&&a.enable(14),y.vertexTangents&&a.enable(15),y.anisotropy&&a.enable(16),y.alphaHash&&a.enable(17),y.batching&&a.enable(18),y.dispersion&&a.enable(19),y.retroreflection&&a.enable(24),y.diffuseRoughness&&a.enable(25),y.batchingColor&&a.enable(20),y.gradientMap&&a.enable(21),y.packedNormalMap&&a.enable(22),y.vertexNormals&&a.enable(23),_.push(a.mask),a.disableAll(),y.fog&&a.enable(0),y.useFog&&a.enable(1),y.flatShading&&a.enable(2),y.logarithmicDepthBuffer&&a.enable(3),y.reversedDepthBuffer&&a.enable(4),y.skinning&&a.enable(5),y.morphTargets&&a.enable(6),y.morphNormals&&a.enable(7),y.morphColors&&a.enable(8),y.premultipliedAlpha&&a.enable(9),y.shadowMapEnabled&&a.enable(10),y.doubleSided&&a.enable(11),y.flipSided&&a.enable(12),y.useDepthPacking&&a.enable(13),y.dithering&&a.enable(14),y.transmission&&a.enable(15),y.sheen&&a.enable(16),y.opaque&&a.enable(17),y.pointsUvs&&a.enable(18),y.decodeVideoTexture&&a.enable(19),y.decodeVideoTextureEmissive&&a.enable(20),y.alphaToCoverage&&a.enable(21),y.numLightProbeGrids>0&&a.enable(22),y.hasPositionAttribute&&a.enable(23),_.push(a.mask)}function M(_){const y=u[_.type];let N;if(y){const R=yn[y];N=Ed.clone(R.uniforms)}else N=_.uniforms;return N}function b(_,y){let N=h.get(y);return N!==void 0?++N.usedTimes:(N=new K0(s,y,_,i),c.push(N),h.set(y,N)),N}function E(_){if(--_.usedTimes===0){const y=c.indexOf(_);c[y]=c[c.length-1],c.pop(),h.delete(_.cacheKey),_.destroy()}}function w(_){o.remove(_)}function A(){o.dispose()}return{getParameters:g,getProgramCacheKey:x,getUniforms:M,acquireProgram:b,releaseProgram:E,releaseShaderCache:w,programs:c,dispose:A}}function tg(){let s=new WeakMap;function t(a){return s.has(a)}function e(a){let o=s.get(a);return o===void 0&&(o={},s.set(a,o)),o}function n(a){s.delete(a)}function i(a,o,l){s.get(a)[o]=l}function r(){s=new WeakMap}return{has:t,get:e,remove:n,update:i,dispose:r}}function eg(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.material.id!==t.material.id?s.material.id-t.material.id:s.materialVariant!==t.materialVariant?s.materialVariant-t.materialVariant:s.z!==t.z?s.z-t.z:s.id-t.id}function sc(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.z!==t.z?t.z-s.z:s.id-t.id}function rc(){const s=[];let t=0;const e=[],n=[],i=[];function r(){t=0,e.length=0,n.length=0,i.length=0}function a(u){let m=0;return u.isInstancedMesh&&(m+=2),u.isSkinnedMesh&&(m+=1),m}function o(u,m,g,x,p,f){let M=s[t];return M===void 0?(M={id:u.id,object:u,geometry:m,material:g,materialVariant:a(u),groupOrder:x,renderOrder:u.renderOrder,z:p,group:f},s[t]=M):(M.id=u.id,M.object=u,M.geometry=m,M.material=g,M.materialVariant=a(u),M.groupOrder=x,M.renderOrder=u.renderOrder,M.z=p,M.group=f),t++,M}function l(u,m,g,x,p,f,M){M.reversedDepth===!0&&(p=-p);const b=o(u,m,g,x,p,f);g.transmission>0?n.push(b):g.transparent===!0?i.push(b):e.push(b)}function c(u,m,g,x,p,f){const M=o(u,m,g,x,p,f);g.transmission>0?n.unshift(M):g.transparent===!0?i.unshift(M):e.unshift(M)}function h(u,m){e.length>1&&e.sort(u||eg),n.length>1&&n.sort(m||sc),i.length>1&&i.sort(m||sc)}function d(){for(let u=t,m=s.length;u<m;u++){const g=s[u];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:e,transmissive:n,transparent:i,init:r,push:l,unshift:c,finish:d,sort:h}}function ng(){let s=new WeakMap;function t(n,i){const r=s.get(n);let a;return r===void 0?(a=new rc,s.set(n,[a])):i>=r.length?(a=new rc,r.push(a)):a=r[i],a}function e(){s=new WeakMap}return{get:t,dispose:e}}function ig(){const s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new O,color:new Nt};break;case"SpotLight":e={position:new O,direction:new O,color:new Nt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new O,color:new Nt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new O,skyColor:new Nt,groundColor:new Nt};break;case"RectAreaLight":e={color:new Nt,position:new O,halfWidth:new O,halfHeight:new O};break}return s[t.id]=e,e}}}function sg(){const s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[t.id]=e,e}}}let rg=0;function ag(s,t){return(t.castShadow?2:0)-(s.castShadow?2:0)+(t.map?1:0)-(s.map?1:0)}function og(s){const t=new ig,e=sg(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new O);const i=new O,r=new me,a=new me;function o(c){let h=0,d=0,u=0;for(let U=0;U<9;U++)n.probe[U].set(0,0,0);let m=0,g=0,x=0,p=0,f=0,M=0,b=0,E=0,w=0,A=0,_=0,y=0,N=0,R=0;c.sort(ag);for(let U=0,G=c.length;U<G;U++){const D=c[U],H=D.color,Y=D.intensity,F=D.distance;let tt=null;if(D.shadow&&D.shadow.map&&(D.shadow.map.texture.format===Ci?tt=D.shadow.map.texture:tt=D.shadow.map.depthTexture||D.shadow.map.texture),D.isAmbientLight)h+=H.r*Y,d+=H.g*Y,u+=H.b*Y;else if(D.isLightProbe){for(let V=0;V<9;V++)n.probe[V].addScaledVector(D.sh.coefficients[V],Y);R++}else if(D.isSunLight){const V=t.get(D);if(V.color.copy(D.color).multiplyScalar(D.intensity),D.castShadow){const j=D.shadow,et=e.get(D);et.shadowIntensity=j.intensity,et.shadowBias=j.bias,et.shadowNormalBias=j.normalBias,et.shadowRadius=j.radius,et.shadowMapSize.copy(j.mapSize).multiply(j.getFrameExtents()),n.sunShadow[g]=et,n.sunShadowMap[g]=tt;const Tt=j.getViewportCount();for(let Ot=0;Ot<Tt;Ot++)n.sunShadowMatrix[x+Ot]=j.getMatrix(Ot),n.sunShadowCascade[x+Ot]=j._cascadeData[Ot];x+=Tt,g++}n.sun[m]=V,m++}else if(D.isDirectionalLight){const V=t.get(D);if(V.color.copy(D.color).multiplyScalar(D.intensity),D.castShadow){const j=D.shadow,et=e.get(D);et.shadowIntensity=j.intensity,et.shadowBias=j.bias,et.shadowNormalBias=j.normalBias,et.shadowRadius=j.radius,et.shadowMapSize=j.mapSize,n.directionalShadow[p]=et,n.directionalShadowMap[p]=tt,n.directionalShadowMatrix[p]=D.shadow.matrix,w++}n.directional[p]=V,p++}else if(D.isSpotLight){const V=t.get(D);V.position.setFromMatrixPosition(D.matrixWorld),V.color.copy(H).multiplyScalar(Y),V.distance=F,V.coneCos=Math.cos(D.angle),V.penumbraCos=Math.cos(D.angle*(1-D.penumbra)),V.decay=D.decay,n.spot[M]=V;const j=D.shadow;if(D.map&&(n.spotLightMap[y]=D.map,y++,j.updateMatrices(D),D.castShadow&&N++),n.spotLightMatrix[M]=j.matrix,D.castShadow){const et=e.get(D);et.shadowIntensity=j.intensity,et.shadowBias=j.bias,et.shadowNormalBias=j.normalBias,et.shadowRadius=j.radius,et.shadowMapSize=j.mapSize,n.spotShadow[M]=et,n.spotShadowMap[M]=tt,_++}M++}else if(D.isRectAreaLight){const V=t.get(D);V.color.copy(H).multiplyScalar(Y),V.halfWidth.set(D.width*.5,0,0),V.halfHeight.set(0,D.height*.5,0),n.rectArea[b]=V,b++}else if(D.isPointLight){const V=t.get(D);if(V.color.copy(D.color).multiplyScalar(D.intensity),V.distance=D.distance,V.decay=D.decay,D.castShadow){const j=D.shadow,et=e.get(D);et.shadowIntensity=j.intensity,et.shadowBias=j.bias,et.shadowNormalBias=j.normalBias,et.shadowRadius=j.radius,et.shadowMapSize=j.mapSize,et.shadowCameraNear=j.camera.near,et.shadowCameraFar=j.camera.far,n.pointShadow[f]=et,n.pointShadowMap[f]=tt,n.pointShadowMatrix[f]=D.shadow.matrix,A++}n.point[f]=V,f++}else if(D.isHemisphereLight){const V=t.get(D);V.skyColor.copy(D.color).multiplyScalar(Y),V.groundColor.copy(D.groundColor).multiplyScalar(Y),n.hemi[E]=V,E++}}b>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=yt.LTC_FLOAT_1,n.rectAreaLTC2=yt.LTC_FLOAT_2):(n.rectAreaLTC1=yt.LTC_HALF_1,n.rectAreaLTC2=yt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=u;const L=n.hash;(L.sunLength!==m||L.directionalLength!==p||L.pointLength!==f||L.spotLength!==M||L.rectAreaLength!==b||L.hemiLength!==E||L.numSunShadows!==g||L.numDirectionalShadows!==w||L.numPointShadows!==A||L.numSpotShadows!==_||L.numSpotMaps!==y||L.numLightProbes!==R)&&(n.sun.length=m,n.directional.length=p,n.spot.length=M,n.rectArea.length=b,n.point.length=f,n.hemi.length=E,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=x,n.sunShadowCascade.length=x,n.directionalShadow.length=w,n.directionalShadowMap.length=w,n.directionalShadowMatrix.length=w,n.pointShadow.length=A,n.pointShadowMap.length=A,n.pointShadowMatrix.length=A,n.spotShadow.length=_,n.spotShadowMap.length=_,n.spotLightMatrix.length=_+y-N,n.spotLightMap.length=y,n.numSpotLightShadowsWithMaps=N,n.numLightProbes=R,L.sunLength=m,L.directionalLength=p,L.pointLength=f,L.spotLength=M,L.rectAreaLength=b,L.hemiLength=E,L.numSunShadows=g,L.numDirectionalShadows=w,L.numPointShadows=A,L.numSpotShadows=_,L.numSpotMaps=y,L.numLightProbes=R,n.version=rg++)}function l(c,h){let d=0,u=0,m=0,g=0,x=0,p=0;const f=h.matrixWorldInverse;for(let M=0,b=c.length;M<b;M++){const E=c[M];if(E.isSunLight){const w=n.sun[d];w.direction.setFromMatrixPosition(E.matrixWorld),w.direction.transformDirection(f),d++}else if(E.isDirectionalLight){const w=n.directional[u];w.direction.setFromMatrixPosition(E.matrixWorld),i.setFromMatrixPosition(E.target.matrixWorld),w.direction.sub(i),w.direction.transformDirection(f),u++}else if(E.isSpotLight){const w=n.spot[g];w.position.setFromMatrixPosition(E.matrixWorld),w.position.applyMatrix4(f),w.direction.setFromMatrixPosition(E.matrixWorld),i.setFromMatrixPosition(E.target.matrixWorld),w.direction.sub(i),w.direction.transformDirection(f),g++}else if(E.isRectAreaLight){const w=n.rectArea[x];w.position.setFromMatrixPosition(E.matrixWorld),w.position.applyMatrix4(f),a.identity(),r.copy(E.matrixWorld),r.premultiply(f),a.extractRotation(r),w.halfWidth.set(E.width*.5,0,0),w.halfHeight.set(0,E.height*.5,0),w.halfWidth.applyMatrix4(a),w.halfHeight.applyMatrix4(a),x++}else if(E.isPointLight){const w=n.point[m];w.position.setFromMatrixPosition(E.matrixWorld),w.position.applyMatrix4(f),m++}else if(E.isHemisphereLight){const w=n.hemi[p];w.direction.setFromMatrixPosition(E.matrixWorld),w.direction.transformDirection(f),p++}}}return{setup:o,setupView:l,state:n}}function ac(s){const t=new og(s),e=[],n=[],i=[];function r(d){h.camera=d,e.length=0,n.length=0,i.length=0}function a(d){d.isLightProbeGrid?i.push(d):e.push(d)}function o(d){n.push(d)}function l(){t.setup(e),i.sort((d,u)=>d.priority-u.priority||d.id-u.id)}function c(d){t.setupView(e,d)}const h={lightsArray:e,shadowsArray:n,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function lg(s){let t=new WeakMap;function e(i,r=0){const a=t.get(i);let o;return a===void 0?(o=new ac(s),t.set(i,[o])):r>=a.length?(o=new ac(s),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}const cg=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,hg=`uniform sampler2D shadow_pass;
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
}`,ug=[new O(1,0,0),new O(-1,0,0),new O(0,1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1)],dg=[new O(0,-1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1),new O(0,-1,0),new O(0,-1,0)],oc=new me,Ms=new O,Aa=new O;function fg(s,t,e){let n=new zs;const i=new se,r=new se,a=new Me,o=new Ad,l=new Rd,c={},h=e.maxTextureSize,d={[Ai]:qe,[qe]:Ai,[En]:En},u=new di({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new se},radius:{value:4}},vertexShader:cg,fragmentShader:hg}),m=u.clone();m.defines.HORIZONTAL_PASS=1;const g=new nn;g.setAttribute("position",new Tn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const x=new Fe(g,u),p=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Ps;let f=this.type;this.render=function(A,_,y){if(p.enabled===!1||p.autoUpdate===!1&&p.needsUpdate===!1||A.length===0)return;this.type===du&&(Vt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Ps);const N=s.getRenderTarget(),R=s.getActiveCubeFace(),L=s.getActiveMipmapLevel(),U=s.state;U.setBlending(es),U.buffers.depth.getReversed()===!0?U.buffers.color.setClear(0,0,0,0):U.buffers.color.setClear(1,1,1,1),U.buffers.depth.setTest(!0),U.setScissorTest(!1);const G=f!==this.type;G&&_.traverse(function(D){D.material&&(Array.isArray(D.material)?D.material.forEach(H=>H.needsUpdate=!0):D.material.needsUpdate=!0)});for(let D=0,H=A.length;D<H;D++){const Y=A[D],F=Y.shadow;if(F===void 0){Vt("WebGLShadowMap:",Y,"has no shadow.");continue}if(F.autoUpdate===!1&&F.needsUpdate===!1)continue;i.copy(F.mapSize);const tt=F.getFrameExtents();i.multiply(tt),r.copy(F.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(r.x=Math.floor(h/tt.x),i.x=r.x*tt.x,F.mapSize.x=r.x),i.y>h&&(r.y=Math.floor(h/tt.y),i.y=r.y*tt.y,F.mapSize.y=r.y));const V=s.state.buffers.depth.getReversed();if(F.camera._reversedDepth=V,F.map===null||G===!0){if(F.map!==null&&(F.map.depthTexture!==null&&(F.map.depthTexture.dispose(),F.map.depthTexture=null),F.map.dispose()),this.type===Rs){if(Y.isPointLight){Vt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}F.map=new wn(i.x,i.y,{format:Ci,type:Rn,minFilter:Ye,magFilter:Ye,generateMipmaps:!1}),F.map.texture.name=Y.name+".shadowMap",F.map.depthTexture=new rs(i.x,i.y,mn),F.map.depthTexture.name=Y.name+".shadowMapDepth",F.map.depthTexture.format=hi,F.map.depthTexture.compareFunction=null,F.map.depthTexture.minFilter=Ne,F.map.depthTexture.magFilter=Ne}else Y.isPointLight?(F.map=new Jo(i.x),F.map.depthTexture=new Ah(i.x,An)):(F.map=new wn(i.x,i.y),F.map.depthTexture=new rs(i.x,i.y,An)),F.map.depthTexture.name=Y.name+".shadowMap",F.map.depthTexture.format=hi,this.type===Ps?(F.map.depthTexture.compareFunction=V?_h:gh,F.map.depthTexture.minFilter=Ye,F.map.depthTexture.magFilter=Ye):(F.map.depthTexture.compareFunction=null,F.map.depthTexture.minFilter=Ne,F.map.depthTexture.magFilter=Ne);F.camera.updateProjectionMatrix()}F.map.isWebGLCubeRenderTarget!==!0&&(F.map.width!==i.x||F.map.height!==i.y)&&F.map.setSize(i.x,i.y);const j=F.map.isWebGLCubeRenderTarget?6:F.getViewportCount();Y.isPointLight!==!0&&F.updateMatrices(Y,y);const et=(F.camera.layers.mask&4294967294)!==0?F.camera.layers:y.layers;for(let Tt=0;Tt<j;Tt++){const Ot=F.getCamera(Tt);if(Y.isPointLight){const q=F.camera,_t=F.matrix,At=Y.distance||q.far;At!==q.far&&(q.far=At,q.updateProjectionMatrix()),Ms.setFromMatrixPosition(Y.matrixWorld),q.position.copy(Ms),Aa.copy(q.position),Aa.add(ug[Tt]),q.up.copy(dg[Tt]),q.lookAt(Aa),q.updateMatrixWorld(),_t.makeTranslation(-Ms.x,-Ms.y,-Ms.z),oc.multiplyMatrices(q.projectionMatrix,q.matrixWorldInverse),F._frustum.setFromProjectionMatrix(oc,q.coordinateSystem,q.reversedDepth)}if(F.map.isWebGLCubeRenderTarget)s.setRenderTarget(F.map,Tt),s.clear();else{Tt===0&&(s.setRenderTarget(F.map),s.clear());const q=F.getViewport(Tt);a.set(r.x*q.x,r.y*q.y,r.x*q.z,r.y*q.w),U.viewport(a)}n=F.getFrustum(Tt),E(_,y,Ot,Y,et,this.type)}F.isPointLightShadow!==!0&&this.type===Rs&&M(F,y),F.needsUpdate=!1}f=this.type,p.needsUpdate=!1,s.setRenderTarget(N,R,L)};function M(A,_){const y=t.update(x);u.defines.VSM_SAMPLES!==A.blurSamples&&(u.defines.VSM_SAMPLES=A.blurSamples,m.defines.VSM_SAMPLES=A.blurSamples,u.needsUpdate=!0,m.needsUpdate=!0),A.mapPass===null?A.mapPass=new wn(i.x,i.y,{format:Ci,type:Rn}):(A.mapPass.width!==A.map.width||A.mapPass.height!==A.map.height)&&A.mapPass.setSize(A.map.width,A.map.height),u.uniforms.shadow_pass.value=A.map.depthTexture,u.uniforms.resolution.value.set(A.map.width,A.map.height),u.uniforms.radius.value=A.radius,s.setRenderTarget(A.mapPass),s.clear(),s.renderBufferDirect(_,null,y,u,x,null),m.uniforms.shadow_pass.value=A.mapPass.texture,m.uniforms.resolution.value.set(A.map.width,A.map.height),m.uniforms.radius.value=A.radius,s.setRenderTarget(A.map),s.clear(),s.renderBufferDirect(_,null,y,m,x,null)}function b(A,_,y,N){let R=null;const L=y.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(L!==void 0)R=L;else if(R=y.isPointLight===!0?l:o,s.localClippingEnabled&&_.clipShadows===!0&&Array.isArray(_.clippingPlanes)&&_.clippingPlanes.length!==0||_.displacementMap&&_.displacementScale!==0||_.alphaMap&&_.alphaTest>0||_.map&&_.alphaTest>0||_.alphaToCoverage===!0){const U=R.uuid,G=_.uuid;let D=c[U];D===void 0&&(D={},c[U]=D);let H=D[G];H===void 0&&(H=R.clone(),D[G]=H,_.addEventListener("dispose",w)),R=H}if(R.visible=_.visible,R.wireframe=_.wireframe,N===Rs?R.side=_.shadowSide!==null?_.shadowSide:_.side:R.side=_.shadowSide!==null?_.shadowSide:d[_.side],R.alphaMap=_.alphaMap,R.alphaTest=_.alphaToCoverage===!0?.5:_.alphaTest,R.map=_.map,R.clipShadows=_.clipShadows,R.clippingPlanes=_.clippingPlanes,R.clipIntersection=_.clipIntersection,R.displacementMap=_.displacementMap,R.displacementScale=_.displacementScale,R.displacementBias=_.displacementBias,R.wireframeLinewidth=_.wireframeLinewidth,R.linewidth=_.linewidth,y.isPointLight===!0&&R.isMeshDistanceMaterial===!0){const U=s.properties.get(R);U.light=y}return R}function E(A,_,y,N,R,L){if(A.visible===!1)return;if(A.layers.test(R)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&L===Rs)&&(!A.frustumCulled||A.intersectsFrustum(n))){A.modelViewMatrix.multiplyMatrices(y.matrixWorldInverse,A.matrixWorld);const D=t.update(A),H=A.material;if(Array.isArray(H)){const Y=D.groups;for(let F=0,tt=Y.length;F<tt;F++){const V=Y[F],j=H[V.materialIndex];if(j&&j.visible){const et=b(A,j,N,L);A.onBeforeShadow(s,A,_,y,D,et,V),s.renderBufferDirect(y,null,D,et,A,V),A.onAfterShadow(s,A,_,y,D,et,V)}}}else if(H.visible){const Y=b(A,H,N,L);A.onBeforeShadow(s,A,_,y,D,Y,null),s.renderBufferDirect(y,null,D,Y,A,null),A.onAfterShadow(s,A,_,y,D,Y,null)}}const G=A.children;for(let D=0,H=G.length;D<H;D++)E(G[D],_,y,N,R,L)}function w(A){A.target.removeEventListener("dispose",w);for(const y in c){const N=c[y],R=A.target.uuid;R in N&&(N[R].dispose(),delete N[R])}}}function pg(s,t){function e(){let C=!1;const $=new Me;let X=null;const dt=new Me(0,0,0,0);return{setMask:function(lt){X!==lt&&!C&&(s.colorMask(lt,lt,lt,lt),X=lt)},setLocked:function(lt){C=lt},setClear:function(lt,ht,Ut,$t,rt){rt===!0&&(lt*=$t,ht*=$t,Ut*=$t),$.set(lt,ht,Ut,$t),dt.equals($)===!1&&(s.clearColor(lt,ht,Ut,$t),dt.copy($))},reset:function(){C=!1,X=null,dt.set(-1,0,0,0)}}}function n(){let C=!1,$=!1,X=null,dt=null,lt=null;return{setReversed:function(ht){if($!==ht){const Ut=t.get("EXT_clip_control");ht?Ut.clipControlEXT(Ut.LOWER_LEFT_EXT,Ut.ZERO_TO_ONE_EXT):Ut.clipControlEXT(Ut.LOWER_LEFT_EXT,Ut.NEGATIVE_ONE_TO_ONE_EXT),$=ht;const $t=lt;lt=null,this.setClear($t)}},getReversed:function(){return $},setTest:function(ht){ht?Mt(s.DEPTH_TEST):Wt(s.DEPTH_TEST)},setMask:function(ht){X!==ht&&!C&&(s.depthMask(ht),X=ht)},setFunc:function(ht){if($&&(ht=Xu[ht]),dt!==ht){switch(ht){case Ha:s.depthFunc(s.NEVER);break;case Va:s.depthFunc(s.ALWAYS);break;case Wa:s.depthFunc(s.LESS);break;case Us:s.depthFunc(s.LEQUAL);break;case Xa:s.depthFunc(s.EQUAL);break;case Ya:s.depthFunc(s.GEQUAL);break;case qa:s.depthFunc(s.GREATER);break;case Ka:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}dt=ht}},setLocked:function(ht){C=ht},setClear:function(ht){lt!==ht&&(lt=ht,$&&(ht=1-ht),s.clearDepth(ht))},reset:function(){C=!1,X=null,dt=null,lt=null,$=!1}}}function i(){let C=!1,$=null,X=null,dt=null,lt=null,ht=null,Ut=null,$t=null,rt=null;return{setTest:function(Ft){C||(Ft?Mt(s.STENCIL_TEST):Wt(s.STENCIL_TEST))},setMask:function(Ft){$!==Ft&&!C&&(s.stencilMask(Ft),$=Ft)},setFunc:function(Ft,Zt,St){(X!==Ft||dt!==Zt||lt!==St)&&(s.stencilFunc(Ft,Zt,St),X=Ft,dt=Zt,lt=St)},setOp:function(Ft,Zt,St){(ht!==Ft||Ut!==Zt||$t!==St)&&(s.stencilOp(Ft,Zt,St),ht=Ft,Ut=Zt,$t=St)},setLocked:function(Ft){C=Ft},setClear:function(Ft){rt!==Ft&&(s.clearStencil(Ft),rt=Ft)},reset:function(){C=!1,$=null,X=null,dt=null,lt=null,ht=null,Ut=null,$t=null,rt=null}}}const r=new e,a=new n,o=new i;let l={};const c=new WeakMap;let h={},d={},u={},m=new WeakMap,g=[],x=null,p=!1,f=null,M=null,b=null,E=null,w=null,A=null,_=null,y=new Nt(0,0,0),N=0,R=!1,L=null,U=null,G=null,D=null,H=null;const Y=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let F=!1,tt=0;const V=s.getParameter(s.VERSION);V.indexOf("WebGL")!==-1?(tt=parseFloat(/^WebGL (\d)/.exec(V)[1]),F=tt>=1):V.indexOf("OpenGL ES")!==-1&&(tt=parseFloat(/^OpenGL ES (\d)/.exec(V)[1]),F=tt>=2);let j=null,et={};const Tt=s.getParameter(s.SCISSOR_BOX),Ot=s.getParameter(s.VIEWPORT),q=new Me().fromArray(Tt),_t=new Me().fromArray(Ot);function At(C,$,X,dt){const lt=new Uint8Array(4),ht=s.createTexture();s.bindTexture(C,ht),s.texParameteri(C,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(C,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let Ut=0;Ut<X;Ut++)C===s.TEXTURE_3D||C===s.TEXTURE_2D_ARRAY?s.texImage3D($,0,s.RGBA,1,1,dt,0,s.RGBA,s.UNSIGNED_BYTE,lt):s.texImage2D($+Ut,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,lt);return ht}const It={};It[s.TEXTURE_2D]=At(s.TEXTURE_2D,s.TEXTURE_2D,1),It[s.TEXTURE_CUBE_MAP]=At(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),It[s.TEXTURE_2D_ARRAY]=At(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),It[s.TEXTURE_3D]=At(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),Mt(s.DEPTH_TEST),a.setFunc(Us),nt(!1),ot(dl),Mt(s.CULL_FACE),be(es);function Mt(C){h[C]!==!0&&(s.enable(C),h[C]=!0)}function Wt(C){h[C]!==!1&&(s.disable(C),h[C]=!1)}function jt(C,$){return u[C]!==$?(s.bindFramebuffer(C,$),u[C]=$,C===s.DRAW_FRAMEBUFFER&&(u[s.FRAMEBUFFER]=$),C===s.FRAMEBUFFER&&(u[s.DRAW_FRAMEBUFFER]=$),!0):!1}function Bt(C,$){let X=g,dt=!1;if(C){X=m.get($),X===void 0&&(X=[],m.set($,X));const lt=C.textures;if(X.length!==lt.length||X[0]!==s.COLOR_ATTACHMENT0){for(let ht=0,Ut=lt.length;ht<Ut;ht++)X[ht]=s.COLOR_ATTACHMENT0+ht;X.length=lt.length,dt=!0}}else X[0]!==s.BACK&&(X[0]=s.BACK,dt=!0);dt&&s.drawBuffers(X)}function Kt(C){return x!==C?(s.useProgram(C),x=C,!0):!1}const oe={[ji]:s.FUNC_ADD,[pu]:s.FUNC_SUBTRACT,[mu]:s.FUNC_REVERSE_SUBTRACT};oe[gu]=s.MIN,oe[_u]=s.MAX;const Qt={[xu]:s.ZERO,[vu]:s.ONE,[Mu]:s.SRC_COLOR,[eh]:s.SRC_ALPHA,[Tu]:s.SRC_ALPHA_SATURATE,[bu]:s.DST_COLOR,[yu]:s.DST_ALPHA,[Su]:s.ONE_MINUS_SRC_COLOR,[nh]:s.ONE_MINUS_SRC_ALPHA,[wu]:s.ONE_MINUS_DST_COLOR,[Eu]:s.ONE_MINUS_DST_ALPHA,[Au]:s.CONSTANT_COLOR,[Ru]:s.ONE_MINUS_CONSTANT_COLOR,[Cu]:s.CONSTANT_ALPHA,[Pu]:s.ONE_MINUS_CONSTANT_ALPHA};function be(C,$,X,dt,lt,ht,Ut,$t,rt,Ft){if(C===es){p===!0&&(Wt(s.BLEND),p=!1);return}if(p===!1&&(Mt(s.BLEND),p=!0),C!==fu){if(C!==f||Ft!==R){if((M!==ji||w!==ji)&&(s.blendEquation(s.FUNC_ADD),M=ji,w=ji),Ft)switch(C){case Ls:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Ga:s.blendFunc(s.ONE,s.ONE);break;case fl:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case pl:s.blendFuncSeparate(s.DST_COLOR,s.ONE_MINUS_SRC_ALPHA,s.ZERO,s.ONE);break;default:ce("WebGLState: Invalid blending: ",C);break}else switch(C){case Ls:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Ga:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE,s.ONE,s.ONE);break;case fl:ce("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case pl:ce("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:ce("WebGLState: Invalid blending: ",C);break}b=null,E=null,A=null,_=null,y.set(0,0,0),N=0,f=C,R=Ft}return}lt=lt||$,ht=ht||X,Ut=Ut||dt,($!==M||lt!==w)&&(s.blendEquationSeparate(oe[$],oe[lt]),M=$,w=lt),(X!==b||dt!==E||ht!==A||Ut!==_)&&(s.blendFuncSeparate(Qt[X],Qt[dt],Qt[ht],Qt[Ut]),b=X,E=dt,A=ht,_=Ut),($t.equals(y)===!1||rt!==N)&&(s.blendColor($t.r,$t.g,$t.b,rt),y.copy($t),N=rt),f=C,R=!1}function xe(C,$){C.side===En?Wt(s.CULL_FACE):Mt(s.CULL_FACE);let X=C.side===qe;$&&(X=!X),nt(X),C.blending===Ls&&C.transparent===!1?be(es):be(C.blending,C.blendEquation,C.blendSrc,C.blendDst,C.blendEquationAlpha,C.blendSrcAlpha,C.blendDstAlpha,C.blendColor,C.blendAlpha,C.premultipliedAlpha),a.setFunc(C.depthFunc),a.setTest(C.depthTest),a.setMask(C.depthWrite),r.setMask(C.colorWrite);const dt=C.stencilWrite;o.setTest(dt),dt&&(o.setMask(C.stencilWriteMask),o.setFunc(C.stencilFunc,C.stencilRef,C.stencilFuncMask),o.setOp(C.stencilFail,C.stencilZFail,C.stencilZPass)),vt(C.polygonOffset,C.polygonOffsetFactor,C.polygonOffsetUnits),C.alphaToCoverage===!0?Mt(s.SAMPLE_ALPHA_TO_COVERAGE):Wt(s.SAMPLE_ALPHA_TO_COVERAGE)}function nt(C){L!==C&&(C?s.frontFace(s.CW):s.frontFace(s.CCW),L=C)}function ot(C){C!==hu?(Mt(s.CULL_FACE),C!==U&&(C===dl?s.cullFace(s.BACK):C===uu?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):Wt(s.CULL_FACE),U=C}function xt(C){C!==G&&(F&&s.lineWidth(C),G=C)}function vt(C,$,X){C?(Mt(s.POLYGON_OFFSET_FILL),(D!==$||H!==X)&&(D=$,H=X,a.getReversed()&&($=-$,X=-X),s.polygonOffset($,X))):Wt(s.POLYGON_OFFSET_FILL)}function at(C){C?Mt(s.SCISSOR_TEST):Wt(s.SCISSOR_TEST)}function bt(C){C===void 0&&(C=s.TEXTURE0+Y-1),j!==C&&(s.activeTexture(C),j=C)}function kt(C,$,X){X===void 0&&(j===null?X=s.TEXTURE0+Y-1:X=j);let dt=et[X];dt===void 0&&(dt={type:void 0,texture:void 0},et[X]=dt),(dt.type!==C||dt.texture!==$)&&(j!==X&&(s.activeTexture(X),j=X),s.bindTexture(C,$||It[C]),dt.type=C,dt.texture=$)}function P(){const C=et[j];C!==void 0&&C.type!==void 0&&(s.bindTexture(C.type,null),C.type=void 0,C.texture=void 0)}function Xt(){try{s.compressedTexImage2D(...arguments)}catch(C){ce("WebGLState:",C)}}function Gt(){try{s.compressedTexImage3D(...arguments)}catch(C){ce("WebGLState:",C)}}function Ht(){try{s.texSubImage2D(...arguments)}catch(C){ce("WebGLState:",C)}}function it(){try{s.texSubImage3D(...arguments)}catch(C){ce("WebGLState:",C)}}function re(){try{s.compressedTexSubImage2D(...arguments)}catch(C){ce("WebGLState:",C)}}function wt(){try{s.compressedTexSubImage3D(...arguments)}catch(C){ce("WebGLState:",C)}}function zt(){try{s.texStorage2D(...arguments)}catch(C){ce("WebGLState:",C)}}function T(){try{s.texStorage3D(...arguments)}catch(C){ce("WebGLState:",C)}}function v(){try{s.texImage2D(...arguments)}catch(C){ce("WebGLState:",C)}}function z(){try{s.texImage3D(...arguments)}catch(C){ce("WebGLState:",C)}}function st(C){return d[C]!==void 0?d[C]:s.getParameter(C)}function Q(C,$){d[C]!==$&&(s.pixelStorei(C,$),d[C]=$)}function ct(C){q.equals(C)===!1&&(s.scissor(C.x,C.y,C.z,C.w),q.copy(C))}function mt(C){_t.equals(C)===!1&&(s.viewport(C.x,C.y,C.z,C.w),_t.copy(C))}function K(C,$){let X=c.get($);X===void 0&&(X=new WeakMap,c.set($,X));let dt=X.get(C);dt===void 0&&(dt=s.getUniformBlockIndex($,C.name),s.uniformBlockBinding($,dt,dt),X.set(C,dt))}function Z(C,$,X){const lt=c.get($).get(C);l[lt]!==X&&(s.bindBufferBase(s.UNIFORM_BUFFER,lt,X),l[lt]=X)}function ut(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),a.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),s.pixelStorei(s.PACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!1),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,s.BROWSER_DEFAULT_WEBGL),s.pixelStorei(s.PACK_ROW_LENGTH,0),s.pixelStorei(s.PACK_SKIP_PIXELS,0),s.pixelStorei(s.PACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_ROW_LENGTH,0),s.pixelStorei(s.UNPACK_IMAGE_HEIGHT,0),s.pixelStorei(s.UNPACK_SKIP_PIXELS,0),s.pixelStorei(s.UNPACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_SKIP_IMAGES,0),h={},d={},j=null,et={},u={},l={},m=new WeakMap,g=[],x=null,p=!1,f=null,M=null,b=null,E=null,w=null,A=null,_=null,y=new Nt(0,0,0),N=0,R=!1,L=null,U=null,G=null,D=null,H=null,q.set(0,0,s.canvas.width,s.canvas.height),_t.set(0,0,s.canvas.width,s.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:Mt,disable:Wt,bindFramebuffer:jt,drawBuffers:Bt,useProgram:Kt,setBlending:be,setMaterial:xe,setFlipSided:nt,setCullFace:ot,setLineWidth:xt,setPolygonOffset:vt,setScissorTest:at,activeTexture:bt,bindTexture:kt,unbindTexture:P,compressedTexImage2D:Xt,compressedTexImage3D:Gt,texImage2D:v,texImage3D:z,pixelStorei:Q,getParameter:st,updateUBOMapping:K,uniformBlockBinding:Z,texStorage2D:zt,texStorage3D:T,texSubImage2D:Ht,texSubImage3D:it,compressedTexSubImage2D:re,compressedTexSubImage3D:wt,scissor:ct,viewport:mt,reset:ut}}function mg(s,t,e,n,i,r,a){const o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new se,h=new WeakMap,d=new Set;let u;const m=new WeakMap,g=new Set,x=new FinalizationRegistry(T=>g.delete(T));let p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function f(T,v){return p?new OffscreenCanvas(T,v):Wr("canvas")}function M(T,v,z){let st=1;const Q=zt(T);if((Q.width>z||Q.height>z)&&(st=z/Math.max(Q.width,Q.height)),st<1)if(typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&T instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&T instanceof ImageBitmap||typeof VideoFrame<"u"&&T instanceof VideoFrame){const ct=Math.floor(st*Q.width),mt=Math.floor(st*Q.height);u===void 0&&(u=f(ct,mt));const K=v?f(ct,mt):u;return K.width=ct,K.height=mt,K.getContext("2d").drawImage(T,0,0,ct,mt),Vt("WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+ct+"x"+mt+")."),K}else return"data"in T&&Vt("WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),T;return T}function b(T){return T.generateMipmaps}function E(T){s.generateMipmap(T)}function w(T){return T.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:T.isWebGL3DRenderTarget?s.TEXTURE_3D:T.isWebGLArrayRenderTarget||T.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function A(T,v,z,st,Q,ct=!1){if(T!==null){if(s[T]!==void 0)return s[T];Vt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+T+"'")}let mt;st&&(mt=t.get("EXT_texture_norm16"),mt||Vt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let K=v;if(v===s.RED&&(z===s.FLOAT&&(K=s.R32F),z===s.HALF_FLOAT&&(K=s.R16F),z===s.UNSIGNED_BYTE&&(K=s.R8),z===s.UNSIGNED_SHORT&&mt&&(K=mt.R16_EXT),z===s.SHORT&&mt&&(K=mt.R16_SNORM_EXT)),v===s.RED_INTEGER&&(z===s.UNSIGNED_BYTE&&(K=s.R8UI),z===s.UNSIGNED_SHORT&&(K=s.R16UI),z===s.UNSIGNED_INT&&(K=s.R32UI),z===s.BYTE&&(K=s.R8I),z===s.SHORT&&(K=s.R16I),z===s.INT&&(K=s.R32I)),v===s.RG&&(z===s.FLOAT&&(K=s.RG32F),z===s.HALF_FLOAT&&(K=s.RG16F),z===s.UNSIGNED_BYTE&&(K=s.RG8),z===s.UNSIGNED_SHORT&&mt&&(K=mt.RG16_EXT),z===s.SHORT&&mt&&(K=mt.RG16_SNORM_EXT)),v===s.RG_INTEGER&&(z===s.UNSIGNED_BYTE&&(K=s.RG8UI),z===s.UNSIGNED_SHORT&&(K=s.RG16UI),z===s.UNSIGNED_INT&&(K=s.RG32UI),z===s.BYTE&&(K=s.RG8I),z===s.SHORT&&(K=s.RG16I),z===s.INT&&(K=s.RG32I)),v===s.RGB_INTEGER&&(z===s.UNSIGNED_BYTE&&(K=s.RGB8UI),z===s.UNSIGNED_SHORT&&(K=s.RGB16UI),z===s.UNSIGNED_INT&&(K=s.RGB32UI),z===s.BYTE&&(K=s.RGB8I),z===s.SHORT&&(K=s.RGB16I),z===s.INT&&(K=s.RGB32I)),v===s.RGBA_INTEGER&&(z===s.UNSIGNED_BYTE&&(K=s.RGBA8UI),z===s.UNSIGNED_SHORT&&(K=s.RGBA16UI),z===s.UNSIGNED_INT&&(K=s.RGBA32UI),z===s.BYTE&&(K=s.RGBA8I),z===s.SHORT&&(K=s.RGBA16I),z===s.INT&&(K=s.RGBA32I)),v===s.RGB&&(z===s.UNSIGNED_SHORT&&mt&&(K=mt.RGB16_EXT),z===s.SHORT&&mt&&(K=mt.RGB16_SNORM_EXT),z===s.UNSIGNED_INT_5_9_9_9_REV&&(K=s.RGB9_E5),z===s.UNSIGNED_INT_10F_11F_11F_REV&&(K=s.R11F_G11F_B10F)),v===s.RGBA){const Z=ct?Vr:ie.getTransfer(Q);z===s.FLOAT&&(K=s.RGBA32F),z===s.HALF_FLOAT&&(K=s.RGBA16F),z===s.UNSIGNED_BYTE&&(K=Z===ue?s.SRGB8_ALPHA8:s.RGBA8),z===s.UNSIGNED_SHORT&&mt&&(K=mt.RGBA16_EXT),z===s.SHORT&&mt&&(K=mt.RGBA16_SNORM_EXT),z===s.UNSIGNED_SHORT_4_4_4_4&&(K=s.RGBA4),z===s.UNSIGNED_SHORT_5_5_5_1&&(K=s.RGB5_A1)}return(K===s.R16F||K===s.R32F||K===s.RG16F||K===s.RG32F||K===s.RGBA16F||K===s.RGBA32F)&&t.get("EXT_color_buffer_float"),K}function _(T,v){let z;return T?v===null||v===An||v===ss?z=s.DEPTH24_STENCIL8:v===mn?z=s.DEPTH32F_STENCIL8:v===Os&&(z=s.DEPTH24_STENCIL8,Vt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):v===null||v===An||v===ss?z=s.DEPTH_COMPONENT24:v===mn?z=s.DEPTH_COMPONENT32F:v===Os&&(z=s.DEPTH_COMPONENT16),z}function y(T,v){return b(T)===!0||T.isFramebufferTexture&&T.minFilter!==Ne&&T.minFilter!==Ye?Math.log2(Math.max(v.width,v.height))+1:T.mipmaps.length>0?T.mipmaps.length:T.isCompressedTexture&&Array.isArray(T.image)?v.mipmaps.length:1}function N(T){const v=new WeakRef(T);n.get(T).__ref=v,g.add(v),x.register(T,v,v)}function R(T){const v=n.get(T).__ref;v!==void 0&&(g.delete(v),x.unregister(v))}function L(T){G(T.target)}function U(T){D(T.target)}function G(T){T.removeEventListener("dispose",L),R(T),Y(T),T.isVideoTexture&&h.delete(T),T.isHTMLTexture&&d.delete(T)}function D(T){T.removeEventListener("dispose",U),R(T),tt(T)}function H(){for(const T of g){const v=T.deref();v!==void 0&&(v.isRenderTarget===!0?D(v):G(v))}g.clear(),d.clear()}function Y(T){const v=n.get(T);if(v.__webglInit===void 0)return;const z=T.source,st=m.get(z);if(st){const Q=st[v.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&F(T),Object.keys(st).length===0&&m.delete(z)}n.remove(T)}function F(T){const v=n.get(T);s.deleteTexture(v.__webglTexture);const z=T.source,st=m.get(z);delete st[v.__cacheKey],a.memory.textures--}function tt(T){const v=n.get(T);v.__depthDisposeCallback&&v.__depthDisposeCallback();const z=T.depthTexture;if(z&&z.renderTarget===T&&G(z),T.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(v.__webglFramebuffer[Q]))for(let ct=0;ct<v.__webglFramebuffer[Q].length;ct++)s.deleteFramebuffer(v.__webglFramebuffer[Q][ct]);else s.deleteFramebuffer(v.__webglFramebuffer[Q]);v.__webglDepthbuffer&&s.deleteRenderbuffer(v.__webglDepthbuffer[Q])}else{if(Array.isArray(v.__webglFramebuffer))for(let Q=0;Q<v.__webglFramebuffer.length;Q++)s.deleteFramebuffer(v.__webglFramebuffer[Q]);else s.deleteFramebuffer(v.__webglFramebuffer);if(v.__webglDepthbuffer&&s.deleteRenderbuffer(v.__webglDepthbuffer),v.__webglMultisampledFramebuffer&&s.deleteFramebuffer(v.__webglMultisampledFramebuffer),v.__webglColorRenderbuffer)for(let Q=0;Q<v.__webglColorRenderbuffer.length;Q++)v.__webglColorRenderbuffer[Q]&&s.deleteRenderbuffer(v.__webglColorRenderbuffer[Q]);v.__webglDepthRenderbuffer&&s.deleteRenderbuffer(v.__webglDepthRenderbuffer)}const st=T.textures;for(let Q=0,ct=st.length;Q<ct;Q++){const mt=n.get(st[Q]);mt.__webglTexture&&(s.deleteTexture(mt.__webglTexture),a.memory.textures--),n.remove(st[Q])}n.remove(T)}let V=0;function j(){V=0}function et(){return V}function Tt(T){V=T}function Ot(){const T=V;return T>=i.maxTextures&&Vt("WebGLTextures: Trying to use "+(T+1)+" texture units while this GPU supports only "+i.maxTextures),V+=1,T}function q(T){const v=[];return v.push(T.wrapS),v.push(T.wrapT),v.push(T.wrapR||0),v.push(T.magFilter),v.push(T.minFilter),v.push(T.anisotropy),v.push(T.internalFormat),v.push(T.format),v.push(T.type),v.push(T.generateMipmaps),v.push(T.mipmapsAutoUpdate),v.push(T.premultiplyAlpha),v.push(T.flipY),v.push(T.unpackAlignment),v.push(T.colorSpace),v.join()}function _t(T,v){const z=n.get(T);if(T.isVideoTexture&&re(T),T.isRenderTargetTexture===!1&&T.isExternalTexture!==!0&&T.version>0&&z.__version!==T.version){const st=T.image;if(st===null)Vt("WebGLRenderer: Texture marked for update but no image data found.");else if(st.complete===!1)Vt("WebGLRenderer: Texture marked for update but image is incomplete");else{xe(z,T,v);return}}else T.isExternalTexture&&(z.__webglTexture=T.sourceTexture?T.sourceTexture:null);e.bindTexture(s.TEXTURE_2D,z.__webglTexture,s.TEXTURE0+v)}function At(T,v){const z=n.get(T);if(T.isRenderTargetTexture===!1&&T.version>0&&z.__version!==T.version){xe(z,T,v);return}else T.isExternalTexture&&(z.__webglTexture=T.sourceTexture?T.sourceTexture:null);e.bindTexture(s.TEXTURE_2D_ARRAY,z.__webglTexture,s.TEXTURE0+v)}function It(T,v){const z=n.get(T);if(T.isRenderTargetTexture===!1&&T.version>0&&z.__version!==T.version){xe(z,T,v);return}e.bindTexture(s.TEXTURE_3D,z.__webglTexture,s.TEXTURE0+v)}function Mt(T,v){const z=n.get(T);if(T.version>0&&z.__version!==T.version){nt(z,T,v);return}e.bindTexture(s.TEXTURE_CUBE_MAP,z.__webglTexture,s.TEXTURE0+v)}const Wt={[Ri]:s.REPEAT,[zn]:s.CLAMP_TO_EDGE,[Za]:s.MIRRORED_REPEAT},jt={[Ne]:s.NEAREST,[Iu]:s.NEAREST_MIPMAP_NEAREST,[Ks]:s.NEAREST_MIPMAP_LINEAR,[Ye]:s.LINEAR,[na]:s.LINEAR_MIPMAP_NEAREST,[kn]:s.LINEAR_MIPMAP_LINEAR},Bt={[Ou]:s.NEVER,[xh]:s.ALWAYS,[Bu]:s.LESS,[gh]:s.LEQUAL,[zu]:s.EQUAL,[_h]:s.GEQUAL,[ku]:s.GREATER,[Gu]:s.NOTEQUAL};function Kt(T,v){if(v.type===mn&&t.has("OES_texture_float_linear")===!1&&(v.magFilter===Ye||v.magFilter===na||v.magFilter===Ks||v.magFilter===kn||v.minFilter===Ye||v.minFilter===na||v.minFilter===Ks||v.minFilter===kn)&&Vt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(T,s.TEXTURE_WRAP_S,Wt[v.wrapS]),s.texParameteri(T,s.TEXTURE_WRAP_T,Wt[v.wrapT]),(T===s.TEXTURE_3D||T===s.TEXTURE_2D_ARRAY)&&s.texParameteri(T,s.TEXTURE_WRAP_R,Wt[v.wrapR]),s.texParameteri(T,s.TEXTURE_MAG_FILTER,jt[v.magFilter]),s.texParameteri(T,s.TEXTURE_MIN_FILTER,jt[v.minFilter]),v.compareFunction&&(s.texParameteri(T,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(T,s.TEXTURE_COMPARE_FUNC,Bt[v.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(v.magFilter===Ne||v.minFilter!==Ks&&v.minFilter!==kn||v.type===mn&&t.has("OES_texture_float_linear")===!1)return;if(v.anisotropy>1||n.get(v).__currentAnisotropy){const z=t.get("EXT_texture_filter_anisotropic");s.texParameterf(T,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v.anisotropy,i.getMaxAnisotropy())),n.get(v).__currentAnisotropy=v.anisotropy}}}function oe(T,v){let z=!1;T.__webglInit===void 0&&(T.__webglInit=!0,v.addEventListener("dispose",L),N(v));const st=v.source;let Q=m.get(st);Q===void 0&&(Q={},m.set(st,Q));const ct=q(v);if(ct!==T.__cacheKey){Q[ct]===void 0&&(Q[ct]={texture:s.createTexture(),usedTimes:0},a.memory.textures++,z=!0),Q[ct].usedTimes++;const mt=Q[T.__cacheKey];mt!==void 0&&(Q[T.__cacheKey].usedTimes--,mt.usedTimes===0&&F(v)),T.__cacheKey=ct,T.__webglTexture=Q[ct].texture}return z}function Qt(T,v,z){return Math.floor(Math.floor(T/z)/v)}function be(T,v,z,st){const ct=T.updateRanges;if(ct.length===0)e.texSubImage2D(s.TEXTURE_2D,0,0,0,v.width,v.height,z,st,v.data);else{ct.sort((C,$)=>C.start-$.start);let mt=0;for(let C=1;C<ct.length;C++){const $=ct[mt],X=ct[C],dt=$.start+$.count,lt=Qt(X.start,v.width,4),ht=Qt($.start,v.width,4);X.start<=dt+1&&lt===ht&&Qt(X.start+X.count-1,v.width,4)===lt?$.count=Math.max($.count,X.start+X.count-$.start):(++mt,ct[mt]=X)}ct.length=mt+1;const K=e.getParameter(s.UNPACK_ROW_LENGTH),Z=e.getParameter(s.UNPACK_SKIP_PIXELS),ut=e.getParameter(s.UNPACK_SKIP_ROWS);e.pixelStorei(s.UNPACK_ROW_LENGTH,v.width);for(let C=0,$=ct.length;C<$;C++){const X=ct[C],dt=Math.floor(X.start/4),lt=Math.ceil(X.count/4),ht=dt%v.width,Ut=Math.floor(dt/v.width),$t=lt,rt=1;e.pixelStorei(s.UNPACK_SKIP_PIXELS,ht),e.pixelStorei(s.UNPACK_SKIP_ROWS,Ut),e.texSubImage2D(s.TEXTURE_2D,0,ht,Ut,$t,rt,z,st,v.data)}T.clearUpdateRanges(),e.pixelStorei(s.UNPACK_ROW_LENGTH,K),e.pixelStorei(s.UNPACK_SKIP_PIXELS,Z),e.pixelStorei(s.UNPACK_SKIP_ROWS,ut)}}function xe(T,v,z){let st=s.TEXTURE_2D;(v.isDataArrayTexture||v.isCompressedArrayTexture)&&(st=s.TEXTURE_2D_ARRAY),v.isData3DTexture&&(st=s.TEXTURE_3D);const Q=oe(T,v),ct=v.source;e.bindTexture(st,T.__webglTexture,s.TEXTURE0+z);const mt=n.get(ct);if(ct.version!==mt.__version||Q===!0){if(e.activeTexture(s.TEXTURE0+z),(typeof ImageBitmap<"u"&&v.image instanceof ImageBitmap)===!1){const rt=ie.getPrimaries(ie.workingColorSpace),Ft=v.colorSpace===Bn?null:ie.getPrimaries(v.colorSpace),Zt=v.colorSpace===Bn||rt===Ft?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,v.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Zt)}e.pixelStorei(s.UNPACK_ALIGNMENT,v.unpackAlignment);let Z=M(v.image,!1,i.maxTextureSize);Z=wt(v,Z);const ut=r.convert(v.format,v.colorSpace),C=r.convert(v.type);let $=A(v.internalFormat,ut,C,v.normalized,v.colorSpace,v.isVideoTexture);Kt(st,v);let X;const dt=v.mipmaps,lt=v.isVideoTexture!==!0,ht=mt.__version===void 0||Q===!0,Ut=ct.dataReady,$t=y(v,Z);if(v.isDepthTexture)$=_(v.format===oi,v.type),ht&&(lt?e.texStorage2D(s.TEXTURE_2D,1,$,Z.width,Z.height):e.texImage2D(s.TEXTURE_2D,0,$,Z.width,Z.height,0,ut,C,null));else if(v.isDataTexture)if(dt.length>0){lt&&ht&&e.texStorage2D(s.TEXTURE_2D,$t,$,dt[0].width,dt[0].height);for(let rt=0,Ft=dt.length;rt<Ft;rt++)X=dt[rt],lt?Ut&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,X.width,X.height,ut,C,X.data):e.texImage2D(s.TEXTURE_2D,rt,$,X.width,X.height,0,ut,C,X.data);v.generateMipmaps=!1}else lt?(ht&&e.texStorage2D(s.TEXTURE_2D,$t,$,Z.width,Z.height),Ut&&be(v,Z,ut,C)):e.texImage2D(s.TEXTURE_2D,0,$,Z.width,Z.height,0,ut,C,Z.data);else if(v.isCompressedTexture)if(v.isCompressedArrayTexture){lt&&ht&&e.texStorage3D(s.TEXTURE_2D_ARRAY,$t,$,dt[0].width,dt[0].height,Z.depth);for(let rt=0,Ft=dt.length;rt<Ft;rt++)if(X=dt[rt],v.format!==bn)if(ut!==null)if(lt){if(Ut)if(v.layerUpdates.size>0){const Zt=kl(X.width,X.height,v.format,v.type);for(const St of v.layerUpdates){const he=X.data.subarray(St*Zt/X.data.BYTES_PER_ELEMENT,(St+1)*Zt/X.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,St,X.width,X.height,1,ut,he)}}else e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,0,X.width,X.height,Z.depth,ut,X.data)}else e.compressedTexImage3D(s.TEXTURE_2D_ARRAY,rt,$,X.width,X.height,Z.depth,0,X.data,0,0);else Vt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else lt?Ut&&e.texSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,0,X.width,X.height,Z.depth,ut,C,X.data):e.texImage3D(s.TEXTURE_2D_ARRAY,rt,$,X.width,X.height,Z.depth,0,ut,C,X.data);v.layerUpdates.size>0&&v.clearLayerUpdates()}else{lt&&ht&&e.texStorage2D(s.TEXTURE_2D,$t,$,dt[0].width,dt[0].height);for(let rt=0,Ft=dt.length;rt<Ft;rt++)X=dt[rt],v.format!==bn?ut!==null?lt?Ut&&e.compressedTexSubImage2D(s.TEXTURE_2D,rt,0,0,X.width,X.height,ut,X.data):e.compressedTexImage2D(s.TEXTURE_2D,rt,$,X.width,X.height,0,X.data):Vt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):lt?Ut&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,X.width,X.height,ut,C,X.data):e.texImage2D(s.TEXTURE_2D,rt,$,X.width,X.height,0,ut,C,X.data)}else if(v.isDataArrayTexture)if(lt){if(ht&&e.texStorage3D(s.TEXTURE_2D_ARRAY,$t,$,Z.width,Z.height,Z.depth),Ut)if(v.layerUpdates.size>0){const rt=kl(Z.width,Z.height,v.format,v.type);for(const Ft of v.layerUpdates){const Zt=Z.data.subarray(Ft*rt/Z.data.BYTES_PER_ELEMENT,(Ft+1)*rt/Z.data.BYTES_PER_ELEMENT);e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,Ft,Z.width,Z.height,1,ut,C,Zt)}v.clearLayerUpdates()}else e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,Z.width,Z.height,Z.depth,ut,C,Z.data)}else e.texImage3D(s.TEXTURE_2D_ARRAY,0,$,Z.width,Z.height,Z.depth,0,ut,C,Z.data);else if(v.isData3DTexture)lt?(ht&&e.texStorage3D(s.TEXTURE_3D,$t,$,Z.width,Z.height,Z.depth),Ut&&e.texSubImage3D(s.TEXTURE_3D,0,0,0,0,Z.width,Z.height,Z.depth,ut,C,Z.data)):e.texImage3D(s.TEXTURE_3D,0,$,Z.width,Z.height,Z.depth,0,ut,C,Z.data);else if(v.isFramebufferTexture){if(ht)if(lt)e.texStorage2D(s.TEXTURE_2D,$t,$,Z.width,Z.height);else{let rt=Z.width,Ft=Z.height;for(let Zt=0;Zt<$t;Zt++)e.texImage2D(s.TEXTURE_2D,Zt,$,rt,Ft,0,ut,C,null),rt>>=1,Ft>>=1}}else if(v.isHTMLTexture){if("texElementImage2D"in s){const rt=s.canvas;if(rt.hasAttribute("layoutsubtree")||rt.setAttribute("layoutsubtree","true"),Z.parentNode!==rt){rt.appendChild(Z),d.add(v),rt.onpaint=Ft=>{const Zt=Ft.changedElements;for(const St of d)Zt.includes(St.image)&&(St.needsUpdate=!0)},rt.requestPaint();return}if(s.texElementImage2D.length===3)s.texElementImage2D(s.TEXTURE_2D,s.RGBA8,Z);else{const Zt=s.RGBA,St=s.RGBA,he=s.UNSIGNED_BYTE;s.texElementImage2D(s.TEXTURE_2D,0,Zt,St,he,Z)}s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE)}}else if(dt.length>0){if(lt&&ht){const rt=zt(dt[0]);e.texStorage2D(s.TEXTURE_2D,$t,$,rt.width,rt.height)}for(let rt=0,Ft=dt.length;rt<Ft;rt++)X=dt[rt],lt?Ut&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,ut,C,X):e.texImage2D(s.TEXTURE_2D,rt,$,ut,C,X);v.generateMipmaps=!1}else if(lt){if(ht){const rt=zt(Z);e.texStorage2D(s.TEXTURE_2D,$t,$,rt.width,rt.height)}Ut&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,ut,C,Z)}else e.texImage2D(s.TEXTURE_2D,0,$,ut,C,Z);b(v)&&v.mipmapsAutoUpdate===!0&&E(st),mt.__version=ct.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function nt(T,v,z){if(v.image.length!==6)return;const st=oe(T,v),Q=v.source;e.bindTexture(s.TEXTURE_CUBE_MAP,T.__webglTexture,s.TEXTURE0+z);const ct=n.get(Q);if(Q.version!==ct.__version||st===!0){e.activeTexture(s.TEXTURE0+z);const mt=ie.getPrimaries(ie.workingColorSpace),K=v.colorSpace===Bn?null:ie.getPrimaries(v.colorSpace),Z=v.colorSpace===Bn||mt===K?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,v.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),e.pixelStorei(s.UNPACK_ALIGNMENT,v.unpackAlignment),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Z);const ut=v.isCompressedTexture||v.image[0].isCompressedTexture,C=v.image[0]&&v.image[0].isDataTexture,$=[];for(let St=0;St<6;St++)!ut&&!C?$[St]=M(v.image[St],!0,i.maxCubemapSize):$[St]=C?v.image[St].image:v.image[St],$[St]=wt(v,$[St]);const X=$[0],dt=r.convert(v.format,v.colorSpace),lt=r.convert(v.type);let ht=A(v.internalFormat,dt,lt,v.normalized,v.colorSpace);const Ut=v.isVideoTexture!==!0,$t=ct.__version===void 0||st===!0,rt=Q.dataReady;let Ft=y(v,X);Kt(s.TEXTURE_CUBE_MAP,v);let Zt;if(v.isDepthTexture){if(ht=_(v.format===oi,v.type),$t)if(Ut)e.texStorage2D(s.TEXTURE_CUBE_MAP,1,ht,X.width,X.height);else for(let St=0;St<6;St++)e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,0,ht,X.width,X.height,0,dt,lt,null)}else if(ut){Ut&&$t&&e.texStorage2D(s.TEXTURE_CUBE_MAP,Ft,ht,X.width,X.height);for(let St=0;St<6;St++){Zt=$[St].mipmaps;for(let he=0;he<Zt.length;he++){const Re=Zt[he];v.format!==bn?dt!==null?Ut?rt&&e.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,he,0,0,Re.width,Re.height,dt,Re.data):e.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,he,ht,Re.width,Re.height,0,Re.data):Vt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ut?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,he,0,0,Re.width,Re.height,dt,lt,Re.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,he,ht,Re.width,Re.height,0,dt,lt,Re.data)}}}else{if(Zt=v.mipmaps,Ut&&$t){Zt.length>0&&Ft++;const St=zt($[0]);e.texStorage2D(s.TEXTURE_CUBE_MAP,Ft,ht,St.width,St.height)}for(let St=0;St<6;St++)if(C){Ut?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,0,0,0,$[St].width,$[St].height,dt,lt,$[St].data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,0,ht,$[St].width,$[St].height,0,dt,lt,$[St].data);for(let he=0;he<Zt.length;he++){const qn=Zt[he].image[St].image;Ut?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,he+1,0,0,qn.width,qn.height,dt,lt,qn.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,he+1,ht,qn.width,qn.height,0,dt,lt,qn.data)}}else{Ut?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,0,0,0,dt,lt,$[St]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,0,ht,dt,lt,$[St]);for(let he=0;he<Zt.length;he++){const Re=Zt[he];Ut?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,he+1,0,0,dt,lt,Re.image[St]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+St,he+1,ht,dt,lt,Re.image[St])}}}b(v)&&v.mipmapsAutoUpdate===!0&&E(s.TEXTURE_CUBE_MAP),ct.__version=Q.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function ot(T,v,z,st,Q,ct){const mt=r.convert(z.format,z.colorSpace),K=r.convert(z.type),Z=A(z.internalFormat,mt,K,z.normalized,z.colorSpace),ut=n.get(v),C=n.get(z);if(C.__renderTarget=v,!ut.__hasExternalTextures){const $=Math.max(1,v.width>>ct),X=Math.max(1,v.height>>ct);Q===s.TEXTURE_3D||Q===s.TEXTURE_2D_ARRAY?e.texImage3D(Q,ct,Z,$,X,v.depth,0,mt,K,null):e.texImage2D(Q,ct,Z,$,X,0,mt,K,null)}e.bindFramebuffer(s.FRAMEBUFFER,T),it(v)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,st,Q,C.__webglTexture,0,Ht(v)):(Q===s.TEXTURE_2D||Q>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,st,Q,C.__webglTexture,ct),e.bindFramebuffer(s.FRAMEBUFFER,null)}function xt(T,v,z){if(s.bindRenderbuffer(s.RENDERBUFFER,T),v.depthBuffer){const st=v.depthTexture,Q=st&&st.isDepthTexture?st.type:null,ct=_(v.stencilBuffer,Q),mt=v.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;it(v)?o.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Ht(v),ct,v.width,v.height):z?s.renderbufferStorageMultisample(s.RENDERBUFFER,Ht(v),ct,v.width,v.height):s.renderbufferStorage(s.RENDERBUFFER,ct,v.width,v.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,mt,s.RENDERBUFFER,T)}else{const st=v.textures;for(let Q=0;Q<st.length;Q++){const ct=st[Q],mt=r.convert(ct.format,ct.colorSpace),K=r.convert(ct.type),Z=A(ct.internalFormat,mt,K,ct.normalized,ct.colorSpace);it(v)?o.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Ht(v),Z,v.width,v.height):z?s.renderbufferStorageMultisample(s.RENDERBUFFER,Ht(v),Z,v.width,v.height):s.renderbufferStorage(s.RENDERBUFFER,Z,v.width,v.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function vt(T,v,z){const st=v.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(s.FRAMEBUFFER,T),!(v.depthTexture&&v.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");const Q=n.get(v.depthTexture);Q.__renderTarget=v;const ct=st?v.depthTexture.image[0]:v.depthTexture.image;(!Q.__webglTexture||ct.width!==v.width||ct.height!==v.height)&&(ct.width=v.width,ct.height=v.height,v.depthTexture.needsUpdate=!0),st?Mt(v.depthTexture,0):_t(v.depthTexture,0);const mt=Q.__webglTexture,K=Ht(v),Z=st?s.TEXTURE_CUBE_MAP_POSITIVE_X+z:s.TEXTURE_2D,ut=v.depthTexture.format===oi?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;if(v.depthTexture.format===hi)it(v)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,ut,Z,mt,0,K):s.framebufferTexture2D(s.FRAMEBUFFER,ut,Z,mt,0);else if(v.depthTexture.format===oi)it(v)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,ut,Z,mt,0,K):s.framebufferTexture2D(s.FRAMEBUFFER,ut,Z,mt,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function at(T){const v=n.get(T),z=T.isWebGLCubeRenderTarget===!0;if(v.__boundDepthTexture!==T.depthTexture){const st=T.depthTexture;if(v.__depthDisposeCallback&&v.__depthDisposeCallback(),st){const Q=()=>{delete v.__boundDepthTexture,delete v.__depthDisposeCallback,st.removeEventListener("dispose",Q)};st.addEventListener("dispose",Q),v.__depthDisposeCallback=Q}v.__boundDepthTexture=st}if(T.depthTexture&&!v.__autoAllocateDepthBuffer)if(z)for(let st=0;st<6;st++)vt(v.__webglFramebuffer[st],T,st);else T.texture.mipmaps.length>0?vt(v.__webglFramebuffer[0],T,0):vt(v.__webglFramebuffer,T,0);else if(z){v.__webglDepthbuffer=[];for(let st=0;st<6;st++)if(e.bindFramebuffer(s.FRAMEBUFFER,v.__webglFramebuffer[st]),v.__webglDepthbuffer[st]===void 0)v.__webglDepthbuffer[st]=s.createRenderbuffer(),xt(v.__webglDepthbuffer[st],T,!1);else{const Q=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ct=v.__webglDepthbuffer[st];s.bindRenderbuffer(s.RENDERBUFFER,ct),s.framebufferRenderbuffer(s.FRAMEBUFFER,Q,s.RENDERBUFFER,ct)}}else if(T.texture.mipmaps.length>0?e.bindFramebuffer(s.FRAMEBUFFER,v.__webglFramebuffer[0]):e.bindFramebuffer(s.FRAMEBUFFER,v.__webglFramebuffer),v.__webglDepthbuffer===void 0)v.__webglDepthbuffer=s.createRenderbuffer(),xt(v.__webglDepthbuffer,T,!1);else{const Q=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ct=v.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,ct),s.framebufferRenderbuffer(s.FRAMEBUFFER,Q,s.RENDERBUFFER,ct)}e.bindFramebuffer(s.FRAMEBUFFER,null)}function bt(T,v,z){const st=n.get(T);v!==void 0&&ot(st.__webglFramebuffer,T,T.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),z!==void 0&&at(T)}function kt(T){const v=T.texture,z=n.get(T),st=n.get(v);T.addEventListener("dispose",U),N(T);const Q=T.textures,ct=T.isWebGLCubeRenderTarget===!0,mt=Q.length>1;if(mt||(st.__webglTexture===void 0&&(st.__webglTexture=s.createTexture()),st.__version=v.version,a.memory.textures++),ct){z.__webglFramebuffer=[];for(let K=0;K<6;K++)if(v.mipmaps.length>0){z.__webglFramebuffer[K]=[];for(let Z=0;Z<v.mipmaps.length;Z++)z.__webglFramebuffer[K][Z]=s.createFramebuffer()}else z.__webglFramebuffer[K]=s.createFramebuffer()}else{if(v.mipmaps.length>0){z.__webglFramebuffer=[];for(let K=0;K<v.mipmaps.length;K++)z.__webglFramebuffer[K]=s.createFramebuffer()}else z.__webglFramebuffer=s.createFramebuffer();if(mt)for(let K=0,Z=Q.length;K<Z;K++){const ut=n.get(Q[K]);ut.__webglTexture===void 0&&(ut.__webglTexture=s.createTexture(),a.memory.textures++)}if(T.samples>0&&it(T)===!1){z.__webglMultisampledFramebuffer=s.createFramebuffer(),z.__webglColorRenderbuffer=[],e.bindFramebuffer(s.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let K=0;K<Q.length;K++){const Z=Q[K];z.__webglColorRenderbuffer[K]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,z.__webglColorRenderbuffer[K]);const ut=r.convert(Z.format,Z.colorSpace),C=r.convert(Z.type),$=A(Z.internalFormat,ut,C,Z.normalized,Z.colorSpace,T.isXRRenderTarget===!0),X=Ht(T);s.renderbufferStorageMultisample(s.RENDERBUFFER,X,$,T.width,T.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+K,s.RENDERBUFFER,z.__webglColorRenderbuffer[K])}s.bindRenderbuffer(s.RENDERBUFFER,null),T.depthBuffer&&(z.__webglDepthRenderbuffer=s.createRenderbuffer(),xt(z.__webglDepthRenderbuffer,T,!0)),e.bindFramebuffer(s.FRAMEBUFFER,null)}}if(ct){e.bindTexture(s.TEXTURE_CUBE_MAP,st.__webglTexture),Kt(s.TEXTURE_CUBE_MAP,v);for(let K=0;K<6;K++)if(v.mipmaps.length>0)for(let Z=0;Z<v.mipmaps.length;Z++)ot(z.__webglFramebuffer[K][Z],T,v,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+K,Z);else ot(z.__webglFramebuffer[K],T,v,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+K,0);b(v)?E(s.TEXTURE_CUBE_MAP):v.mipmaps.length>0&&s.texParameteri(s.TEXTURE_CUBE_MAP,s.TEXTURE_MAX_LEVEL,v.mipmaps.length-1),e.unbindTexture()}else if(mt){for(let K=0,Z=Q.length;K<Z;K++){const ut=Q[K],C=n.get(ut);let $=s.TEXTURE_2D;(T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&($=T.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture($,C.__webglTexture),Kt($,ut),ot(z.__webglFramebuffer,T,ut,s.COLOR_ATTACHMENT0+K,$,0),b(ut)&&E($)}e.unbindTexture()}else{let K=s.TEXTURE_2D;if((T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(K=T.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(K,st.__webglTexture),Kt(K,v),v.mipmaps.length>0)for(let Z=0;Z<v.mipmaps.length;Z++)ot(z.__webglFramebuffer[Z],T,v,s.COLOR_ATTACHMENT0,K,Z);else ot(z.__webglFramebuffer,T,v,s.COLOR_ATTACHMENT0,K,0);b(v)?E(K):v.mipmaps.length>0&&s.texParameteri(K,s.TEXTURE_MAX_LEVEL,v.mipmaps.length-1),e.unbindTexture()}T.depthBuffer&&at(T)}function P(T){const v=T.textures;for(let z=0,st=v.length;z<st;z++){const Q=v[z];if(b(Q)&&Q.mipmapsAutoUpdate===!0){const ct=w(T),mt=n.get(Q).__webglTexture;e.bindTexture(ct,mt),E(ct),e.unbindTexture()}}}const Xt=[];function Gt(T){if(T.samples>0){if(it(T)===!1){const v=T.textures,z=T.width,st=T.height;let Q=s.COLOR_BUFFER_BIT;const ct=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,mt=n.get(T),K=v.length>1;if(K)for(let ut=0;ut<v.length;ut++)e.bindFramebuffer(s.FRAMEBUFFER,mt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ut,s.RENDERBUFFER,null),e.bindFramebuffer(s.FRAMEBUFFER,mt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+ut,s.TEXTURE_2D,null,0);e.bindFramebuffer(s.READ_FRAMEBUFFER,mt.__webglMultisampledFramebuffer),T.texture.mipmaps.length>0?e.bindFramebuffer(s.DRAW_FRAMEBUFFER,mt.__webglFramebuffer[0]):e.bindFramebuffer(s.DRAW_FRAMEBUFFER,mt.__webglFramebuffer);for(let ut=0;ut<v.length;ut++){if(T.resolveDepthBuffer&&(T.depthBuffer&&(Q|=s.DEPTH_BUFFER_BIT),T.stencilBuffer&&T.resolveStencilBuffer&&(Q|=s.STENCIL_BUFFER_BIT)),K){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,mt.__webglColorRenderbuffer[ut]);const C=n.get(v[ut]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,C,0)}s.blitFramebuffer(0,0,z,st,0,0,z,st,Q,s.NEAREST),l===!0&&(Xt.length=0,Xt.push(s.COLOR_ATTACHMENT0+ut),T.depthBuffer&&T.storeMultisampledDepthBuffer===!1&&Xt.push(ct),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,Xt))}if(e.bindFramebuffer(s.READ_FRAMEBUFFER,null),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),K)for(let ut=0;ut<v.length;ut++){e.bindFramebuffer(s.FRAMEBUFFER,mt.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ut,s.RENDERBUFFER,mt.__webglColorRenderbuffer[ut]);const C=n.get(v[ut]).__webglTexture;e.bindFramebuffer(s.FRAMEBUFFER,mt.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+ut,s.TEXTURE_2D,C,0)}e.bindFramebuffer(s.DRAW_FRAMEBUFFER,mt.__webglMultisampledFramebuffer)}else if(T.depthBuffer&&T.storeMultisampledDepthBuffer===!1&&l){const v=T.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[v])}}}function Ht(T){return Math.min(i.maxSamples,T.samples)}function it(T){const v=n.get(T);return T.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&v.__useRenderToTexture!==!1}function re(T){const v=a.render.frame;h.get(T)!==v&&(h.set(T,v),T.update())}function wt(T,v){const z=T.colorSpace,st=T.format,Q=T.type;return T.isCompressedTexture===!0||T.isVideoTexture===!0||z!==Hr&&z!==Bn&&(ie.getTransfer(z)===ue?(st!==bn||Q!==tn)&&Vt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):ce("WebGLTextures: Unsupported texture color space:",z)),v}function zt(T){return typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement?(c.width=T.naturalWidth||T.width,c.height=T.naturalHeight||T.height):typeof VideoFrame<"u"&&T instanceof VideoFrame?(c.width=T.displayWidth,c.height=T.displayHeight):(c.width=T.width,c.height=T.height),c}this.allocateTextureUnit=Ot,this.resetTextureUnits=j,this.getTextureUnits=et,this.setTextureUnits=Tt,this.setTexture2D=_t,this.setTexture2DArray=At,this.setTexture3D=It,this.setTextureCube=Mt,this.rebindTextures=bt,this.setupRenderTarget=kt,this.updateRenderTargetMipmap=P,this.updateMultisampleRenderTarget=Gt,this.setupDepthRenderbuffer=at,this.setupFrameBufferTexture=ot,this.useMultisampledRTT=it,this.dispose=H}function gg(s,t){function e(n,i=Bn){let r;const a=ie.getTransfer(i);if(n===tn)return s.UNSIGNED_BYTE;if(n===Bo)return s.UNSIGNED_SHORT_4_4_4_4;if(n===zo)return s.UNSIGNED_SHORT_5_5_5_1;if(n===dh)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===fh)return s.UNSIGNED_INT_10F_11F_11F_REV;if(n===hh)return s.BYTE;if(n===uh)return s.SHORT;if(n===Os)return s.UNSIGNED_SHORT;if(n===Oo)return s.INT;if(n===An)return s.UNSIGNED_INT;if(n===mn)return s.FLOAT;if(n===Rn)return s.HALF_FLOAT;if(n===ph)return s.ALPHA;if(n===mh)return s.RGB;if(n===bn)return s.RGBA;if(n===hi)return s.DEPTH_COMPONENT;if(n===oi)return s.DEPTH_STENCIL;if(n===ko)return s.RED;if(n===Go)return s.RED_INTEGER;if(n===Ci)return s.RG;if(n===Ho)return s.RG_INTEGER;if(n===Vo)return s.RGBA_INTEGER;if(n===Pr||n===Lr||n===Dr||n===Ir)if(a===ue)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Pr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Lr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Dr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Ir)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Pr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Lr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Dr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Ir)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===$a||n===Ja||n===Qa||n===ja)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===$a)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Ja)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Qa)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===ja)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===to||n===eo||n===no||n===io||n===so||n===zr||n===ro)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===to||n===eo)return a===ue?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===no)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===io)return r.COMPRESSED_R11_EAC;if(n===so)return r.COMPRESSED_SIGNED_R11_EAC;if(n===zr)return r.COMPRESSED_RG11_EAC;if(n===ro)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===ao||n===oo||n===lo||n===co||n===ho||n===uo||n===fo||n===po||n===mo||n===go||n===_o||n===xo||n===vo||n===Mo)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===ao)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===oo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===lo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===co)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===ho)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===uo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===fo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===po)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===mo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===go)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===_o)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===xo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===vo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Mo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===So||n===yo||n===Eo)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===So)return a===ue?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===yo)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Eo)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===bo||n===wo||n===kr||n===To)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===bo)return r.COMPRESSED_RED_RGTC1_EXT;if(n===wo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===kr)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===To)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===ss?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:e}}const _g=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,xg=`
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

}`;class vg{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){const n=new Rh(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){const e=t.cameras[0].viewport,n=new di({vertexShader:_g,fragmentShader:xg,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Fe(new hs(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class Mg extends Pi{constructor(t,e){super();const n=this;let i=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,d=null,u=null,m=null,g=null;const x=typeof XRWebGLBinding<"u",p=new vg,f={},M=e.getContextAttributes();let b=null,E=null;const w=[],A=[],_=new se;let y=null,N=null;const R=new dn;R.viewport=new Me;const L=new dn;L.viewport=new Me;const U=[R,L],G=new Ld;let D=null,H=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(q){let _t=w[q];return _t===void 0&&(_t=new ca,w[q]=_t),_t.getTargetRaySpace()},this.getControllerGrip=function(q){let _t=w[q];return _t===void 0&&(_t=new ca,w[q]=_t),_t.getGripSpace()},this.getHand=function(q){let _t=w[q];return _t===void 0&&(_t=new ca,w[q]=_t),_t.getHandSpace()};function Y(q){const _t=A.indexOf(q.inputSource);if(_t===-1)return;const At=w[_t];At!==void 0&&(At.update(q.inputSource,q.frame,c||a),At.dispatchEvent({type:q.type,data:q.inputSource}))}function F(){i.removeEventListener("select",Y),i.removeEventListener("selectstart",Y),i.removeEventListener("selectend",Y),i.removeEventListener("squeeze",Y),i.removeEventListener("squeezestart",Y),i.removeEventListener("squeezeend",Y),i.removeEventListener("end",F),i.removeEventListener("inputsourceschange",tt);for(let q=0;q<w.length;q++){const _t=A[q];_t!==null&&(A[q]=null,w[q].disconnect(_t))}D=null,H=null,p.reset();for(const q in f)delete f[q];if(t.setRenderTarget(b),m=null,u=null,d=null,i=null,E=null,Ot.stop(),n.isPresenting=!1,t.setPixelRatio(y),t.setSize(_.width,_.height,!1),N!==null){const q=N.camera;q.fov=N.fov,q.zoom=N.zoom,q.updateProjectionMatrix(),N=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(q){r=q,n.isPresenting===!0&&Vt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(q){o=q,n.isPresenting===!0&&Vt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(q){c=q},this.getBaseLayer=function(){return u!==null?u:m},this.getBinding=function(){return d===null&&x&&(d=new XRWebGLBinding(i,e)),d},this.getFrame=function(){return g},this.getSession=function(){return i},this.setSession=async function(q){if(i=q,i!==null){if(b=t.getRenderTarget(),i.addEventListener("select",Y),i.addEventListener("selectstart",Y),i.addEventListener("selectend",Y),i.addEventListener("squeeze",Y),i.addEventListener("squeezestart",Y),i.addEventListener("squeezeend",Y),i.addEventListener("end",F),i.addEventListener("inputsourceschange",tt),M.xrCompatible!==!0&&await e.makeXRCompatible(),y=t.getPixelRatio(),t.getSize(_),x&&"createProjectionLayer"in XRWebGLBinding.prototype){let At=null,It=null,Mt=null;M.depth&&(Mt=M.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,At=M.stencil?oi:hi,It=M.stencil?ss:An);const Wt={colorFormat:e.RGBA8,depthFormat:Mt,scaleFactor:r};d=this.getBinding(),u=d.createProjectionLayer(Wt),i.updateRenderState({layers:[u]}),t.setPixelRatio(1),t.setSize(u.textureWidth,u.textureHeight,!1),E=new wn(u.textureWidth,u.textureHeight,{format:bn,type:tn,depthTexture:new rs(u.textureWidth,u.textureHeight,It,void 0,void 0,void 0,void 0,void 0,void 0,At),stencilBuffer:M.stencil,colorSpace:t.outputColorSpace,samples:M.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}else{const At={antialias:M.antialias,alpha:!0,depth:M.depth,stencil:M.stencil,framebufferScaleFactor:r};m=new XRWebGLLayer(i,e,At),i.updateRenderState({baseLayer:m}),t.setPixelRatio(1),t.setSize(m.framebufferWidth,m.framebufferHeight,!1),E=new wn(m.framebufferWidth,m.framebufferHeight,{format:bn,type:tn,colorSpace:t.outputColorSpace,stencilBuffer:M.stencil,resolveDepthBuffer:m.ignoreDepthValues===!1,resolveStencilBuffer:m.ignoreDepthValues===!1,storeMultisampledDepthBuffer:m.ignoreDepthValues===!1,storeMultisampledStencilBuffer:m.ignoreDepthValues===!1})}E.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await i.requestReferenceSpace(o),Ot.setContext(i),Ot.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return p.getDepthTexture()};function tt(q){for(let _t=0;_t<q.removed.length;_t++){const At=q.removed[_t],It=A.indexOf(At);It>=0&&(A[It]=null,w[It].disconnect(At))}for(let _t=0;_t<q.added.length;_t++){const At=q.added[_t];let It=A.indexOf(At);if(It===-1){for(let Wt=0;Wt<w.length;Wt++)if(Wt>=A.length){A.push(At),It=Wt;break}else if(A[Wt]===null){A[Wt]=At,It=Wt;break}if(It===-1)break}const Mt=w[It];Mt&&Mt.connect(At)}}function V(q,_t){_t===null?q.matrixWorld.copy(q.matrix):q.matrixWorld.multiplyMatrices(_t.matrixWorld,q.matrix),q.matrixWorldInverse.copy(q.matrixWorld).invert()}this.updateCamera=function(q){if(i===null)return;let _t=q.near,At=q.far;p.texture!==null&&(p.depthNear>0&&(_t=p.depthNear),p.depthFar>0&&(At=p.depthFar)),G.near=L.near=R.near=_t,G.far=L.far=R.far=At,(D!==G.near||H!==G.far)&&(i.updateRenderState({depthNear:G.near,depthFar:G.far}),D=G.near,H=G.far),G.layers.mask=q.layers.mask|6,R.layers.mask=G.layers.mask&-5,L.layers.mask=G.layers.mask&-3;const It=q.parent,Mt=G.cameras;V(G,It);for(let Wt=0;Wt<Mt.length;Wt++)V(Mt[Wt],It);G.projectionMatrix.copy(R.projectionMatrix),G.projectionMatrixInverse.copy(R.projectionMatrixInverse),N===null&&q.isPerspectiveCamera&&(N={camera:q,fov:q.fov,zoom:q.zoom}),j(q,G,It)};function j(q,_t,At){At===null?q.matrix.copy(_t.matrixWorld):(q.matrix.copy(At.matrixWorld),q.matrix.invert(),q.matrix.multiply(_t.matrixWorld)),q.matrix.decompose(q.position,q.quaternion,q.scale),q.updateMatrixWorld(!0),q.projectionMatrix.copy(_t.projectionMatrix),q.projectionMatrixInverse.copy(_t.projectionMatrixInverse),q.isPerspectiveCamera&&(q.fov=Ro*2*Math.atan(1/q.projectionMatrix.elements[5]),q.zoom=1)}this.getCamera=function(){return G},this.getFoveation=function(){if(!(u===null&&m===null))return l},this.setFoveation=function(q){l=q,u!==null&&(u.fixedFoveation=q),m!==null&&m.fixedFoveation!==void 0&&(m.fixedFoveation=q)},this.hasDepthSensing=function(){return p.texture!==null},this.getDepthSensingMesh=function(){return p.getMesh(G)},this.getCameraTexture=function(q){return f[q]};let et=null;function Tt(q,_t){if(h=_t.getViewerPose(c||a),g=_t,h!==null){const At=h.views;m!==null&&(t.setRenderTargetFramebuffer(E,m.framebuffer),t.setRenderTarget(E));let It=!1;At.length!==G.cameras.length&&(G.cameras.length=0,It=!0);for(let Bt=0;Bt<At.length;Bt++){const Kt=At[Bt];let oe=null;if(m!==null)oe=m.getViewport(Kt);else{const be=d.getViewSubImage(u,Kt);oe=be.viewport,Bt===0&&(t.setRenderTargetTextures(E,be.colorTexture,be.depthStencilTexture),t.setRenderTarget(E))}let Qt=U[Bt];Qt===void 0&&(Qt=new dn,Qt.layers.enable(Bt),Qt.viewport=new Me,U[Bt]=Qt),Qt.matrix.fromArray(Kt.transform.matrix),Qt.matrix.decompose(Qt.position,Qt.quaternion,Qt.scale),Qt.projectionMatrix.fromArray(Kt.projectionMatrix),Qt.projectionMatrixInverse.copy(Qt.projectionMatrix).invert(),Qt.viewport.set(oe.x,oe.y,oe.width,oe.height),Bt===0&&(G.matrix.copy(Qt.matrix),G.matrix.decompose(G.position,G.quaternion,G.scale)),It===!0&&G.cameras.push(Qt)}const Mt=i.enabledFeatures;if(Mt&&Mt.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&x){d=n.getBinding();const Bt=d.getDepthInformation(At[0]);Bt&&Bt.isValid&&Bt.texture&&p.init(Bt,i.renderState)}if(Mt&&Mt.includes("camera-access")&&x){t.state.unbindTexture(),d=n.getBinding();for(let Bt=0;Bt<At.length;Bt++){const Kt=At[Bt].camera;if(Kt){let oe=f[Kt];oe||(oe=new Rh,f[Kt]=oe);const Qt=d.getCameraImage(Kt);oe.sourceTexture=Qt}}}}for(let At=0;At<w.length;At++){const It=A[At],Mt=w[At];It!==null&&Mt!==void 0&&Mt.update(It,_t,c||a)}et&&et(q,_t),_t.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:_t}),g=null}const Ot=new Uh;Ot.setAnimationLoop(Tt),this.setAnimationLoop=function(q){et=q},this.dispose=function(){}}}const Sg=new me,Xh=new qt;Xh.set(-1,0,0,0,1,0,0,0,1);function yg(s,t){function e(p,f){p.matrixAutoUpdate===!0&&p.updateMatrix(),f.value.copy(p.matrix)}function n(p,f){f.color.getRGB(p.fogColor.value,Ch(s)),f.isFog?(p.fogNear.value=f.near,p.fogFar.value=f.far):f.isFogExp2&&(p.fogDensity.value=f.density)}function i(p,f,M,b,E){f.isNodeMaterial?f.uniformsNeedUpdate=!1:f.isMeshBasicMaterial?r(p,f):f.isMeshLambertMaterial?(r(p,f),f.envMap&&(p.envMapIntensity.value=f.envMapIntensity)):f.isMeshToonMaterial?(r(p,f),d(p,f)):f.isMeshPhongMaterial?(r(p,f),h(p,f),f.envMap&&(p.envMapIntensity.value=f.envMapIntensity)):f.isMeshStandardMaterial?(r(p,f),u(p,f),f.isMeshPhysicalMaterial&&m(p,f,E)):f.isMeshMatcapMaterial?(r(p,f),g(p,f)):f.isMeshDepthMaterial?r(p,f):f.isMeshDistanceMaterial?(r(p,f),x(p,f)):f.isMeshNormalMaterial?r(p,f):f.isLineBasicMaterial?(a(p,f),f.isLineDashedMaterial&&o(p,f)):f.isPointsMaterial?l(p,f,M,b):f.isSpriteMaterial?c(p,f):f.isShadowMaterial?(p.color.value.copy(f.color),p.opacity.value=f.opacity):f.isShaderMaterial&&(f.uniformsNeedUpdate=!1)}function r(p,f){p.opacity.value=f.opacity,f.color&&p.diffuse.value.copy(f.color),f.emissive&&p.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity),f.map&&(p.map.value=f.map,e(f.map,p.mapTransform)),f.alphaMap&&(p.alphaMap.value=f.alphaMap,e(f.alphaMap,p.alphaMapTransform)),f.bumpMap&&(p.bumpMap.value=f.bumpMap,e(f.bumpMap,p.bumpMapTransform),p.bumpScale.value=f.bumpScale,f.side===qe&&(p.bumpScale.value*=-1)),f.normalMap&&(p.normalMap.value=f.normalMap,e(f.normalMap,p.normalMapTransform),p.normalScale.value.copy(f.normalScale),f.side===qe&&p.normalScale.value.negate()),f.displacementMap&&(p.displacementMap.value=f.displacementMap,e(f.displacementMap,p.displacementMapTransform),p.displacementScale.value=f.displacementScale,p.displacementBias.value=f.displacementBias),f.emissiveMap&&(p.emissiveMap.value=f.emissiveMap,e(f.emissiveMap,p.emissiveMapTransform)),f.specularMap&&(p.specularMap.value=f.specularMap,e(f.specularMap,p.specularMapTransform)),f.alphaTest>0&&(p.alphaTest.value=f.alphaTest);const M=t.get(f),b=M.envMap,E=M.envMapRotation;b&&(p.envMap.value=b,p.envMapRotation.value.setFromMatrix4(Sg.makeRotationFromEuler(E)).transpose(),b.isCubeTexture&&b.isRenderTargetTexture===!1&&p.envMapRotation.value.premultiply(Xh),p.reflectivity.value=f.reflectivity,p.ior.value=f.ior,p.refractionRatio.value=f.refractionRatio),f.lightMap&&(p.lightMap.value=f.lightMap,p.lightMapIntensity.value=f.lightMapIntensity,e(f.lightMap,p.lightMapTransform)),f.aoMap&&(p.aoMap.value=f.aoMap,p.aoMapIntensity.value=f.aoMapIntensity,e(f.aoMap,p.aoMapTransform))}function a(p,f){p.diffuse.value.copy(f.color),p.opacity.value=f.opacity,f.map&&(p.map.value=f.map,e(f.map,p.mapTransform))}function o(p,f){p.dashSize.value=f.dashSize,p.totalSize.value=f.dashSize+f.gapSize,p.scale.value=f.scale}function l(p,f,M,b){p.diffuse.value.copy(f.color),p.opacity.value=f.opacity,p.size.value=f.size*M,p.scale.value=b*.5,f.map&&(p.map.value=f.map,e(f.map,p.uvTransform)),f.alphaMap&&(p.alphaMap.value=f.alphaMap,e(f.alphaMap,p.alphaMapTransform)),f.alphaTest>0&&(p.alphaTest.value=f.alphaTest)}function c(p,f){p.diffuse.value.copy(f.color),p.opacity.value=f.opacity,p.rotation.value=f.rotation,f.map&&(p.map.value=f.map,e(f.map,p.mapTransform)),f.alphaMap&&(p.alphaMap.value=f.alphaMap,e(f.alphaMap,p.alphaMapTransform)),f.alphaTest>0&&(p.alphaTest.value=f.alphaTest)}function h(p,f){p.specular.value.copy(f.specular),p.shininess.value=Math.max(f.shininess,1e-4)}function d(p,f){f.gradientMap&&(p.gradientMap.value=f.gradientMap)}function u(p,f){p.metalness.value=f.metalness,f.metalnessMap&&(p.metalnessMap.value=f.metalnessMap,e(f.metalnessMap,p.metalnessMapTransform)),p.roughness.value=f.roughness,f.roughnessMap&&(p.roughnessMap.value=f.roughnessMap,e(f.roughnessMap,p.roughnessMapTransform)),f.envMap&&(p.envMapIntensity.value=f.envMapIntensity)}function m(p,f,M){p.ior.value=f.ior,f.diffuseRoughness>0&&(p.diffuseRoughness.value=f.diffuseRoughness,f.diffuseRoughnessMap&&(p.diffuseRoughnessMap.value=f.diffuseRoughnessMap,e(f.diffuseRoughnessMap,p.diffuseRoughnessMapTransform))),f.sheen>0&&(p.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen),p.sheenRoughness.value=f.sheenRoughness,f.sheenColorMap&&(p.sheenColorMap.value=f.sheenColorMap,e(f.sheenColorMap,p.sheenColorMapTransform)),f.sheenRoughnessMap&&(p.sheenRoughnessMap.value=f.sheenRoughnessMap,e(f.sheenRoughnessMap,p.sheenRoughnessMapTransform))),f.clearcoat>0&&(p.clearcoat.value=f.clearcoat,p.clearcoatRoughness.value=f.clearcoatRoughness,f.clearcoatMap&&(p.clearcoatMap.value=f.clearcoatMap,e(f.clearcoatMap,p.clearcoatMapTransform)),f.clearcoatRoughnessMap&&(p.clearcoatRoughnessMap.value=f.clearcoatRoughnessMap,e(f.clearcoatRoughnessMap,p.clearcoatRoughnessMapTransform)),f.clearcoatNormalMap&&(p.clearcoatNormalMap.value=f.clearcoatNormalMap,e(f.clearcoatNormalMap,p.clearcoatNormalMapTransform),p.clearcoatNormalScale.value.copy(f.clearcoatNormalScale),f.side===qe&&p.clearcoatNormalScale.value.negate())),f.dispersion>0&&(p.dispersion.value=f.dispersion),f.retroreflectivity>0&&(p.retroreflectivity.value=f.retroreflectivity),f.iridescence>0&&(p.iridescence.value=f.iridescence,p.iridescenceIOR.value=f.iridescenceIOR,p.iridescenceThicknessMinimum.value=f.iridescenceThicknessMinimum,p.iridescenceThicknessMaximum.value=f.iridescenceThicknessMaximum,f.iridescenceMap&&(p.iridescenceMap.value=f.iridescenceMap,e(f.iridescenceMap,p.iridescenceMapTransform)),f.iridescenceThicknessMap&&(p.iridescenceThicknessMap.value=f.iridescenceThicknessMap,e(f.iridescenceThicknessMap,p.iridescenceThicknessMapTransform))),f.transmission>0&&(p.transmission.value=f.transmission,p.transmissionSamplerMap.value=M.texture,p.transmissionSamplerSize.value.set(M.width,M.height),f.transmissionMap&&(p.transmissionMap.value=f.transmissionMap,e(f.transmissionMap,p.transmissionMapTransform)),p.thickness.value=f.thickness,f.thicknessMap&&(p.thicknessMap.value=f.thicknessMap,e(f.thicknessMap,p.thicknessMapTransform)),p.attenuationDistance.value=f.attenuationDistance,p.attenuationColor.value.copy(f.attenuationColor)),f.anisotropy>0&&(p.anisotropyVector.value.set(f.anisotropy*Math.cos(f.anisotropyRotation),f.anisotropy*Math.sin(f.anisotropyRotation)),f.anisotropyMap&&(p.anisotropyMap.value=f.anisotropyMap,e(f.anisotropyMap,p.anisotropyMapTransform))),p.specularIntensity.value=f.specularIntensity,p.specularColor.value.copy(f.specularColor),f.specularColorMap&&(p.specularColorMap.value=f.specularColorMap,e(f.specularColorMap,p.specularColorMapTransform)),f.specularIntensityMap&&(p.specularIntensityMap.value=f.specularIntensityMap,e(f.specularIntensityMap,p.specularIntensityMapTransform))}function g(p,f){f.matcap&&(p.matcap.value=f.matcap)}function x(p,f){const M=t.get(f).light;p.referencePosition.value.setFromMatrixPosition(M.matrixWorld),p.nearDistance.value=M.shadow.camera.near,p.farDistance.value=M.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function Eg(s,t,e,n){let i={},r={};function a(M,b){const E=b.program;n.uniformBlockBinding(M,E,i[M.id])}function o(M,b){let E=i[M.id];E===void 0&&(g(M),E=l(M),i[M.id]=E,M.addEventListener("dispose",p));const w=b.program;n.updateUBOMapping(M,w);const A=t.render.frame;r[M.id]!==A&&(c(M),r[M.id]=A)}function l(M){const b=s.createBuffer(),E=M.__size,w=M.usage;return s.bindBuffer(s.UNIFORM_BUFFER,b),s.bufferData(s.UNIFORM_BUFFER,E,w),s.bindBuffer(s.UNIFORM_BUFFER,null),b}function c(M){const b=i[M.id],E=M.uniforms,w=M.__cache;s.bindBuffer(s.UNIFORM_BUFFER,b);for(let A=0,_=E.length;A<_;A++){const y=E[A];if(Array.isArray(y))for(let N=0,R=y.length;N<R;N++)h(y[N],A,N,w);else h(y,A,0,w)}s.bindBuffer(s.UNIFORM_BUFFER,null)}function h(M,b,E,w){if(u(M,b,E,w)===!0){const A=M.__offset,_=M.value;if(Array.isArray(_)){let y=0;for(let N=0;N<_.length;N++){const R=_[N],L=x(R,!0);d(R,M.__data,y),y+=L.storage/Float32Array.BYTES_PER_ELEMENT}}else d(_,M.__data,0);s.bufferSubData(s.UNIFORM_BUFFER,A,M.__data)}}function d(M,b,E){typeof M=="number"||typeof M=="boolean"?b[E]=M:M.isMatrix3?(b[E]=M.elements[0],b[E+1]=M.elements[1],b[E+2]=M.elements[2],b[E+3]=0,b[E+4]=M.elements[3],b[E+5]=M.elements[4],b[E+6]=M.elements[5],b[E+7]=0,b[E+8]=M.elements[6],b[E+9]=M.elements[7],b[E+10]=M.elements[8],b[E+11]=0):ArrayBuffer.isView(M)?b.set(M.subarray(0,b.length-E),E):M.toArray(b,E)}function u(M,b,E,w){const A=M.value,_=b+"_"+E;if(Array.isArray(A)){w[_]===void 0&&(w[_]=[]);const y=w[_];let N=!1;for(let R=0;R<A.length;R++)m(A[R],y,R)===!0&&(N=!0);return N}return m(A,w,_)}function m(M,b,E){if(b[E]===void 0)return typeof M=="number"||typeof M=="boolean"?b[E]=M:ArrayBuffer.isView(M)?b[E]=M.slice():b[E]=M.clone(),!0;{const w=b[E];if(typeof M=="number"||typeof M=="boolean"){if(w!==M)return b[E]=M,!0}else{if(ArrayBuffer.isView(M))return!0;if(w.equals(M)===!1)return w.copy(M),!0}}return!1}function g(M){const b=M.uniforms;let E=0;const w=16;for(let _=0,y=b.length;_<y;_++){const N=Array.isArray(b[_])?b[_]:[b[_]];for(let R=0,L=N.length;R<L;R++){const U=N[R],G=Array.isArray(U.value)?U.value:[U.value],D=Array.isArray(b[_])||Array.isArray(U.value);let H=E;for(let F=0,tt=G.length;F<tt;F++){const V=G[F],j=x(V,D),et=E%w,Tt=et%j.boundary,Ot=et+Tt;E+=Tt,Ot!==0&&w-Ot<j.storage&&(E+=w-Ot),F===0&&(H=E),E+=j.storage}const Y=U.type==="int"?Int32Array:U.type==="uint"?Uint32Array:Float32Array;U.__data=new Y((E-H)/Float32Array.BYTES_PER_ELEMENT),U.__offset=H}}const A=E%w;return A>0&&(E+=w-A),M.__size=E,M.__cache={},this}function x(M,b){const E={boundary:0,storage:0};return typeof M=="number"||typeof M=="boolean"?(E.boundary=4,E.storage=4):M.isVector2?(E.boundary=8,E.storage=8):M.isVector3||M.isColor?(E.boundary=16,E.storage=12):M.isVector4?(E.boundary=16,E.storage=16):M.isMatrix3?(E.boundary=16,E.storage=48):M.isMatrix4?(E.boundary=16,E.storage=64):M.isTexture?Vt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(M)?(E.boundary=16,E.storage=M.byteLength):Vt("WebGLRenderer: Unsupported uniform value type.",M),b===!0&&(E.boundary=16,E.storage=Math.ceil(E.storage/16)*16),E}function p(M){const b=M.target;b.removeEventListener("dispose",p),s.deleteBuffer(i[b.id]),delete i[b.id],delete r[b.id]}function f(){for(const M in i)s.deleteBuffer(i[M]);i={},r={}}return{bind:a,update:o,dispose:f}}const bg=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let xn=null;function wg(){return xn===null&&(xn=new Eh(bg,16,16,Ci,Rn),xn.name="DFG_LUT",xn.minFilter=Ye,xn.magFilter=Ye,xn.wrapS=zn,xn.wrapT=zn,xn.generateMipmaps=!1,xn.needsUpdate=!0),xn}class Tg{constructor(t={}){const{canvas:e=Vu(),context:n=null,depth:i=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:u=!1,outputBufferType:m=tn}=t;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=a;const x=m,p=new Set([Vo,Ho,Go]),f=new Set([tn,An,Os,ss,Bo,zo]),M=new Uint32Array(4),b=new Int32Array(4),E={textures:[],min:[],max:[],resolution:[]};let w=null,A=null;const _=[],y=[];let N=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Hn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const R=this;let L=!1,U=null,G=null,D=null,H=null;this._outputColorSpace=Xe;let Y=0,F=0,tt=null,V=-1,j=null;const et=new Me,Tt=new Me;let Ot=null;const q=new Nt(0);let _t=0,At=e.width,It=e.height,Mt=1,Wt=null,jt=null;const Bt=new Me(0,0,At,It),Kt=new Me(0,0,At,It);let oe=!1;const Qt=new zs,be=new $o;let xe=!1,nt=!1;const ot=new me,xt=new O,vt=new Me,at={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let bt=!1;function kt(){return tt===null?Mt:1}let P=n;function Xt(S,I){return e.getContext(S,I)}let Gt,Ht,it,re,wt,zt,T,v,z,st,Q,ct,mt,K,Z,ut,C,$,X,dt,lt,ht,Ut;try{const S={alpha:!0,depth:i,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${No}`),e.addEventListener("webglcontextlost",Ft,!1),e.addEventListener("webglcontextrestored",Zt,!1),e.addEventListener("webglcontextcreationerror",St,!1),P===null){const I="webgl2";if(P=Xt(I,S),P===null)throw Xt(I)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}$t()}catch(S){throw e.removeEventListener("webglcontextlost",Ft,!1),e.removeEventListener("webglcontextrestored",Zt,!1),e.removeEventListener("webglcontextcreationerror",St,!1),ce("WebGLRenderer: "+S.message),S}function $t(){Gt=new Cm(P),Gt.init(),lt=new gg(P,Gt),Ht=new xm(P,Gt,t,lt),it=new pg(P,Gt),Ht.reversedDepthBuffer&&u&&it.buffers.depth.setReversed(!0),G=P.createFramebuffer(),D=P.createFramebuffer(),H=P.createFramebuffer(),re=new Dm(P),wt=new tg,zt=new mg(P,Gt,it,wt,Ht,lt,re),T=new Rm(R),v=new Id(P),ht=new gm(P,v),z=new Pm(P,v,re,ht),st=new Nm(P,z,v,ht,re),$=new Im(P,Ht,zt),Z=new vm(wt),Q=new j0(R,T,Gt,Ht,ht,Z),ct=new yg(R,wt),mt=new ng,K=new lg(Gt),C=new mm(R,T,it,st,g,l),ut=new fg(R,st,Ht),Ut=new Eg(P,re,Ht,it),X=new _m(P,Gt,re),dt=new Lm(P,Gt,re),re.programs=Q.programs,R.capabilities=Ht,R.extensions=Gt,R.properties=wt,R.renderLists=mt,R.shadowMap=ut,R.state=it,R.info=re}x!==tn&&(N=new Fm(x,e.width,e.height,o,i,r));const rt=new Mg(R,P);this.xr=rt,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){const S=Gt.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){const S=Gt.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return Mt},this.setPixelRatio=function(S){S!==void 0&&(Mt=S,this.setSize(At,It,!1))},this.getSize=function(S){return S.set(At,It)},this.setSize=function(S,I,W=!0){if(rt.isPresenting){Vt("WebGLRenderer: Can't change size while VR device is presenting.");return}At=S,It=I,e.width=Math.floor(S*Mt),e.height=Math.floor(I*Mt),W===!0&&(e.style.width=S+"px",e.style.height=I+"px"),N!==null&&N.setSize(e.width,e.height),this.setViewport(0,0,S,I)},this.getDrawingBufferSize=function(S){return S.set(At*Mt,It*Mt).floor()},this.setDrawingBufferSize=function(S,I,W){At=S,It=I,Mt=W,e.width=Math.floor(S*W),e.height=Math.floor(I*W),this.setViewport(0,0,S,I)},this.setEffects=function(S){if(x===tn){ce("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(S){for(let I=0;I<S.length;I++)if(S[I].isOutputPass===!0){Vt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}N.setEffects(S||[])},this.getCurrentViewport=function(S){return S.copy(et)},this.getViewport=function(S){return S.copy(Bt)},this.setViewport=function(S,I,W,B){S.isVector4?Bt.set(S.x,S.y,S.z,S.w):Bt.set(S,I,W,B),it.viewport(et.copy(Bt).multiplyScalar(kt()).round())},this.getScissor=function(S){return S.copy(Kt)},this.setScissor=function(S,I,W,B){S.isVector4?Kt.set(S.x,S.y,S.z,S.w):Kt.set(S,I,W,B),it.scissor(Tt.copy(Kt).multiplyScalar(kt()).round())},this.getScissorTest=function(){return oe},this.setScissorTest=function(S){it.setScissorTest(oe=S)},this.setOpaqueSort=function(S){Wt=S},this.setTransparentSort=function(S){jt=S},this.getClearColor=function(S){return S.copy(C.getClearColor())},this.setClearColor=function(){C.setClearColor(...arguments)},this.getClearAlpha=function(){return C.getClearAlpha()},this.setClearAlpha=function(){C.setClearAlpha(...arguments)},this.clear=function(S=!0,I=!0,W=!0){let B=0;if(S){let k=!1;if(tt!==null){const gt=tt.texture.format;k=p.has(gt)}if(k){const gt=tt.texture.type,Rt=f.has(gt),pt=C.getClearColor(),Et=C.getClearAlpha(),Lt=pt.r,Yt=pt.g,te=pt.b;Rt?(M[0]=Lt,M[1]=Yt,M[2]=te,M[3]=Et,P.clearBufferuiv(P.COLOR,0,M)):(b[0]=Lt,b[1]=Yt,b[2]=te,b[3]=Et,P.clearBufferiv(P.COLOR,0,b))}else B|=P.COLOR_BUFFER_BIT}I&&(B|=P.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),W&&(B|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),B!==0&&P.clear(B)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(S){S.setRenderer(this),U=S},this.dispose=function(){e.removeEventListener("webglcontextlost",Ft,!1),e.removeEventListener("webglcontextrestored",Zt,!1),e.removeEventListener("webglcontextcreationerror",St,!1),C.dispose(),mt.dispose(),K.dispose(),zt.dispose(),wt.dispose(),T.dispose(),st.dispose(),z.dispose(),ht.dispose(),Ut.dispose(),Q.dispose(),rt.dispose(),rt.removeEventListener("sessionstart",nl),rt.removeEventListener("sessionend",il),pi.stop()};function Ft(S){S.preventDefault(),_l("WebGLRenderer: Context Lost."),L=!0}function Zt(){_l("WebGLRenderer: Context Restored."),L=!1;const S=re.autoReset,I=ut.enabled,W=ut.autoUpdate,B=ut.needsUpdate,k=ut.type;$t(),re.autoReset=S,ut.enabled=I,ut.autoUpdate=W,ut.needsUpdate=B,ut.type=k}function St(S){ce("WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function he(S){const I=S.target;I.removeEventListener("dispose",he),Re(I)}function Re(S){qn(S),wt.remove(S)}function qn(S){const I=wt.get(S).programs;I!==void 0&&(I.forEach(function(W){Q.releaseProgram(W)}),S.isShaderMaterial&&Q.releaseShaderCache(S))}this.renderBufferDirect=function(S,I,W,B,k,gt){I===null&&(I=at);const Rt=k.isMesh&&k.matrixWorld.determinantAffine()<0,pt=ou(S,I,W,B,k);it.setMaterial(B,Rt);let Et=W.index,Lt=1;if(B.wireframe===!0){if(Et=z.getWireframeAttribute(W),Et===void 0)return;Lt=2}const Yt=W.drawRange,te=W.attributes.position;let Ct=Yt.start*Lt,ee=(Yt.start+Yt.count)*Lt;gt!==null&&(Ct=Math.max(Ct,gt.start*Lt),ee=Math.min(ee,(gt.start+gt.count)*Lt)),Et!==null?(Ct=Math.max(Ct,0),ee=Math.min(ee,Et.count)):te!=null&&(Ct=Math.max(Ct,0),ee=Math.min(ee,te.count));const Se=ee-Ct;if(Se<0||Se===1/0)return;ht.setup(k,B,pt,W,Et);let pe,fe=X;if(Et!==null&&(pe=v.get(Et),fe=dt,fe.setIndex(pe)),k.isMesh)B.wireframe===!0?(it.setLineWidth(B.wireframeLinewidth*kt()),fe.setMode(P.LINES)):fe.setMode(P.TRIANGLES);else if(k.isLine){let Oe=B.linewidth;Oe===void 0&&(Oe=1),it.setLineWidth(Oe*kt()),k.isLineSegments?fe.setMode(P.LINES):k.isLineLoop?fe.setMode(P.LINE_LOOP):fe.setMode(P.LINE_STRIP)}else k.isPoints?fe.setMode(P.POINTS):k.isSprite&&fe.setMode(P.TRIANGLES);if(k.isBatchedMesh)if(Gt.get("WEBGL_multi_draw"))fe.renderMultiDraw(k._multiDrawStarts,k._multiDrawCounts,k._multiDrawCount);else{const Oe=k._multiDrawStarts,Pt=k._multiDrawCounts,Ve=k._multiDrawCount,le=Et?v.get(Et).bytesPerElement:1,mi=wt.get(B).currentProgram.getUniforms();for(let Be=0;Be<Ve;Be++)mi.setValue(P,"_gl_DrawID",Be),fe.render(Oe[Be]/le,Pt[Be])}else if(k.isInstancedMesh)fe.renderInstances(Ct,Se,k.count);else if(W.isInstancedBufferGeometry){const Oe=W._maxInstanceCount!==void 0?W._maxInstanceCount:1/0,Pt=Math.min(W.instanceCount,Oe);fe.renderInstances(Ct,Se,Pt)}else fe.render(Ct,Se)};function el(S,I,W,B){U!==null&&S.isNodeMaterial&&U.setObject(B,S),xe===!0&&Z.setState(S,W,!1),S.transparent===!0&&S.side===En&&S.forceSinglePass===!1?(S.side=qe,S.needsUpdate=!0,fs(S,I,B),S.side=Ai,S.needsUpdate=!0,fs(S,I,B),S.side=En):fs(S,I,B)}this.compile=function(S,I,W=null){W===null&&(W=S),U!==null&&U.renderStart(S,I,W),A=K.get(W),A.init(I),y.push(A),W.traverseVisible(function(k){k.isLight&&k.layers.test(I.layers)&&(A.pushLight(k),k.castShadow&&A.pushShadow(k))}),S!==W&&S.traverseVisible(function(k){k.isLight&&k.layers.test(I.layers)&&(A.pushLight(k),k.castShadow&&A.pushShadow(k))}),A.setupLights(),U!==null&&U.updateLights(A.state.lightsArray),nt=this.localClippingEnabled,xe=Z.init(this.clippingPlanes,nt),xe===!0&&Z.setGlobalState(this.clippingPlanes,I),U!==null&&ut.render(A.state.shadowsArray,W,I);const B=new Set;return S.traverse(function(k){if(!(k.isMesh||k.isPoints||k.isLine||k.isSprite))return;const gt=k.material;if(gt)if(Array.isArray(gt))for(let Rt=0;Rt<gt.length;Rt++){const pt=gt[Rt];el(pt,W,I,k),B.add(pt)}else el(gt,W,I,k),B.add(gt)}),A=y.pop(),U!==null&&U.renderEnd(),B},this.compileAsync=function(S,I,W=null){const B=this.compile(S,I,W);return new Promise(k=>{function gt(){if(B.forEach(function(Rt){const Et=wt.get(Rt).currentProgram;(Et===void 0||Et.isReady())&&B.delete(Rt)}),B.size===0){k(S);return}setTimeout(gt,10)}Gt.get("KHR_parallel_shader_compile")!==null?gt():setTimeout(gt,10)})};let Qr=null;function ru(S){Qr&&Qr(S)}function nl(){pi.stop()}function il(){pi.start()}const pi=new Uh;pi.setAnimationLoop(ru),typeof self<"u"&&pi.setContext(self),this.setAnimationLoop=function(S){Qr=S,rt.setAnimationLoop(S),S===null?pi.stop():pi.start()},rt.addEventListener("sessionstart",nl),rt.addEventListener("sessionend",il),this.render=function(S,I){if(I!==void 0&&I.isCamera!==!0){ce("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(L===!0)return;U!==null&&U.renderStart(S,I);const W=rt.enabled===!0&&rt.isPresenting===!0,B=N!==null&&(tt===null||W)&&N.begin(R,tt);if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),I.parent===null&&I.matrixWorldAutoUpdate===!0&&I.updateMatrixWorld(),rt.enabled===!0&&rt.isPresenting===!0&&(N===null||N.isCompositing()===!1)&&(rt.cameraAutoUpdate===!0&&rt.updateCamera(I),I=rt.getCamera()),S.isScene===!0&&S.onBeforeRender(R,S,I,tt),A=K.get(S,y.length),A.init(I),A.state.textureUnits=zt.getTextureUnits(),y.push(A),ot.multiplyMatrices(I.projectionMatrix,I.matrixWorldInverse),I.isArrayCamera?be.setFromArrayCamera(I):Qt.setFromProjectionMatrix(ot,gn,I.reversedDepth),nt=this.localClippingEnabled,xe=Z.init(this.clippingPlanes,nt),w=mt.get(S,_.length),w.init(),_.push(w),this.info.render.frame++,rt.enabled===!0&&rt.isPresenting===!0){const Rt=R.xr.getDepthSensingMesh();Rt!==null&&jr(Rt,I,-1/0,R.sortObjects)}jr(S,I,0,R.sortObjects),w.finish(),U!==null&&U.updateLights(A.state.lightsArray),R.sortObjects===!0&&w.sort(Wt,jt),bt=rt.enabled===!1||rt.isPresenting===!1||rt.hasDepthSensing()===!1,bt&&C.addToRenderList(w,S),this.info.autoReset===!0&&this.info.reset(),xe===!0&&Z.beginShadows();const k=A.state.shadowsArray;if(ut.render(k,S,I),xe===!0&&Z.endShadows(),(B&&N.hasRenderPass())===!1){const Rt=w.opaque,pt=w.transmissive;if(A.setupLights(),I.isArrayCamera){const Et=I.cameras;if(pt.length>0)for(let Lt=0,Yt=Et.length;Lt<Yt;Lt++){const te=Et[Lt];rl(Rt,pt,S,te)}bt&&C.render(S);for(let Lt=0,Yt=Et.length;Lt<Yt;Lt++){const te=Et[Lt];sl(w,S,te,te.viewport)}}else pt.length>0&&rl(Rt,pt,S,I),bt&&C.render(S),sl(w,S,I)}tt!==null&&F===0&&(zt.updateMultisampleRenderTarget(tt),zt.updateRenderTargetMipmap(tt)),B&&N.end(R),S.isScene===!0&&S.onAfterRender(R,S,I),ht.resetDefaultState(),V=-1,j=null,y.pop(),y.length>0?(A=y[y.length-1],zt.setTextureUnits(A.state.textureUnits),xe===!0&&Z.setGlobalState(R.clippingPlanes,A.state.camera)):A=null,_.pop(),_.length>0?w=_[_.length-1]:w=null,U!==null&&U.renderEnd()};function jr(S,I,W,B){if(S.visible===!1)return;if(S.layers.test(I.layers)){if(S.isGroup)W=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(I);else if(S.isLight)A.pushLight(S),S.castShadow&&A.pushShadow(S);else if(S.isSprite){const Rt=I.isArrayCamera?be:Qt;if(!S.frustumCulled||S.intersectsFrustum(Rt)){B&&vt.setFromMatrixPosition(S.matrixWorld).applyMatrix4(ot);const pt=st.update(S),Et=S.material;Et.visible&&w.push(S,pt,Et,W,vt.z,null,I)}}else if(S.isMesh||S.isLine||S.isPoints){const Rt=I.isArrayCamera?be:Qt;if(!S.frustumCulled||S.intersectsFrustum(Rt)){const pt=st.update(S),Et=S.material;if(B&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),vt.copy(S.boundingSphere.center)):(pt.boundingSphere===null&&pt.computeBoundingSphere(),vt.copy(pt.boundingSphere.center)),vt.applyMatrix4(S.matrixWorld).applyMatrix4(ot)),Array.isArray(Et)){const Lt=pt.groups;for(let Yt=0,te=Lt.length;Yt<te;Yt++){const Ct=Lt[Yt],ee=Et[Ct.materialIndex];ee&&ee.visible&&w.push(S,pt,ee,W,vt.z,Ct,I)}}else Et.visible&&w.push(S,pt,Et,W,vt.z,null,I)}}}const gt=S.children;for(let Rt=0,pt=gt.length;Rt<pt;Rt++)jr(gt[Rt],I,W,B)}function sl(S,I,W,B){const{opaque:k,transmissive:gt,transparent:Rt}=S;A.setupLightsView(W),xe===!0&&Z.setGlobalState(R.clippingPlanes,W),B&&it.viewport(et.copy(B)),k.length>0&&Ys(k,I,W),gt.length>0&&Ys(gt,I,W),Rt.length>0&&Ys(Rt,I,W),it.buffers.depth.setTest(!0),it.buffers.depth.setMask(!0),it.buffers.color.setMask(!0),it.setPolygonOffset(!1)}function rl(S,I,W,B){if((W.isScene===!0?W.overrideMaterial:null)!==null)return;if(A.state.transmissionRenderTarget[B.id]===void 0){const Ct=Gt.has("EXT_color_buffer_half_float")||Gt.has("EXT_color_buffer_float");A.state.transmissionRenderTarget[B.id]=new wn(1,1,{generateMipmaps:!0,type:Ct?Rn:tn,minFilter:kn,samples:Math.max(4,Ht.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:ie.workingColorSpace})}const gt=A.state.transmissionRenderTarget[B.id],Rt=B.viewport||et;gt.setSize(Rt.z*R.transmissionResolutionScale,Rt.w*R.transmissionResolutionScale);const pt=R.getRenderTarget(),Et=R.getActiveCubeFace(),Lt=R.getActiveMipmapLevel();R.setRenderTarget(gt),R.getClearColor(q),_t=R.getClearAlpha(),_t<1&&R.setClearColor(16777215,.5),R.clear(),bt&&C.render(W);const Yt=R.toneMapping;R.toneMapping=Hn;const te=B.viewport;if(B.viewport!==void 0&&(B.viewport=void 0),A.setupLightsView(B),xe===!0&&Z.setGlobalState(R.clippingPlanes,B),Ys(S,W,B),zt.updateMultisampleRenderTarget(gt),zt.updateRenderTargetMipmap(gt),Gt.has("WEBGL_multisampled_render_to_texture")===!1){let Ct=!1;for(let ee=0,Se=I.length;ee<Se;ee++){const pe=I[ee],{object:fe,geometry:Oe,material:Pt,group:Ve}=pe;if(Pt.side===En&&fe.layers.test(B.layers)){const le=Pt.side;Pt.side=qe,Pt.needsUpdate=!0,al(fe,W,B,Oe,Pt,Ve),Pt.side=le,Pt.needsUpdate=!0,Ct=!0}}Ct===!0&&(zt.updateMultisampleRenderTarget(gt),zt.updateRenderTargetMipmap(gt))}R.setRenderTarget(pt,Et,Lt),R.setClearColor(q,_t),te!==void 0&&(B.viewport=te),R.toneMapping=Yt}function Ys(S,I,W){const B=I.isScene===!0?I.overrideMaterial:null;for(let k=0,gt=S.length;k<gt;k++){const Rt=S[k],{object:pt,geometry:Et,group:Lt}=Rt;let Yt=Rt.material;Yt.allowOverride===!0&&B!==null&&(Yt=B),pt.layers.test(W.layers)&&al(pt,I,W,Et,Yt,Lt)}}function al(S,I,W,B,k,gt){U!==null&&k.isNodeMaterial&&U.setObject(S,k),S.onBeforeRender(R,I,W,B,k,gt),S.modelViewMatrix.multiplyMatrices(W.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),k.onBeforeRender(R,I,W,B,S,gt),k.transparent===!0&&k.side===En&&k.forceSinglePass===!1?(k.side=qe,k.needsUpdate=!0,R.renderBufferDirect(W,I,B,k,S,gt),k.side=Ai,k.needsUpdate=!0,R.renderBufferDirect(W,I,B,k,S,gt),k.side=En):R.renderBufferDirect(W,I,B,k,S,gt),S.onAfterRender(R,I,W,B,k,gt)}function ol(S){let I=0;for(const W of S)W.texture!==null&&I++;return I}function fs(S,I,W){I.isScene!==!0&&(I=at);const B=wt.get(S),k=A.state.lights,gt=A.state.shadowsArray,Rt=k.state.version,pt=Q.getParameters(S,k.state,gt,I,W,A.state.lightProbeGridArray),Et=Q.getProgramCacheKey(pt);let Lt=B.programs;B.environment=S.isMeshStandardMaterial||S.isMeshLambertMaterial||S.isMeshPhongMaterial?I.environment:null,B.fog=I.fog;const Yt=S.isMeshStandardMaterial||S.isMeshLambertMaterial&&!S.envMap||S.isMeshPhongMaterial&&!S.envMap;B.envMap=T.get(S.envMap||B.environment,Yt),B.envMapRotation=B.environment!==null&&S.envMap===null?I.environmentRotation:S.envMapRotation,Lt===void 0&&(S.addEventListener("dispose",he),Lt=new Map,B.programs=Lt,B.programVariants=new Map);let te=Lt.get(Et);if(te!==void 0){if(B.currentProgram===te&&B.lightsStateVersion===Rt)return cl(S,pt),te}else pt.uniforms=Q.getUniforms(S),U!==null&&S.isNodeMaterial&&U.build(S,W,pt),S.onBeforeCompile(pt,R),te=Q.acquireProgram(pt,Et),Lt.set(Et,te),B.uniforms=pt.uniforms;const Ct=B.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(Ct.clippingPlanes=Z.uniform),cl(S,pt),B.needsLights=cu(S),B.lightsStateVersion=Rt,B.needsLights&&(Ct.ambientLightColor.value=k.state.ambient,Ct.lightProbe.value=k.state.probe,Ct.sunLights.value=k.state.sun,Ct.sunLightShadows.value=k.state.sunShadow,Ct.directionalLights.value=k.state.directional,Ct.directionalLightShadows.value=k.state.directionalShadow,Ct.spotLights.value=k.state.spot,Ct.spotLightShadows.value=k.state.spotShadow,Ct.rectAreaLights.value=k.state.rectArea,Ct.ltc_1.value=k.state.rectAreaLTC1,Ct.ltc_2.value=k.state.rectAreaLTC2,Ct.pointLights.value=k.state.point,Ct.pointLightShadows.value=k.state.pointShadow,Ct.hemisphereLights.value=k.state.hemi,Ct.sunShadowMatrix.value=k.state.sunShadowMatrix,Ct.sunShadowCascade.value=k.state.sunShadowCascade,Ct.directionalShadowMatrix.value=k.state.directionalShadowMatrix,Ct.spotLightMatrix.value=k.state.spotLightMatrix,Ct.spotLightMap.value=k.state.spotLightMap,Ct.pointShadowMatrix.value=k.state.pointShadowMatrix),B.numLightProbeGrids=ol(A.state.lightProbeGridArray),B.currentProgram=te,B.uniformsList=null,te}function au(S,I,W,B,k){const gt=wt.get(S),Rt=gt.currentProgram.id+","+B+","+k;let pt=gt.programVariants.get(Rt);return pt===void 0?(pt=fs(S,I,W),gt.programVariants.set(Rt,pt)):(gt.currentProgram=pt,gt.uniformsList=null,gt.outputColorSpace=B,gt.toneMapping=k),pt}function ll(S){if(S.uniformsList===null){const I=S.currentProgram.getUniforms();S.uniformsList=Or.seqWithValue(I.seq,S.uniforms)}return S.uniformsList}function cl(S,I){const W=wt.get(S);W.outputColorSpace=I.outputColorSpace,W.batching=I.batching,W.batchingColor=I.batchingColor,W.instancing=I.instancing,W.instancingColor=I.instancingColor,W.instancingMorph=I.instancingMorph,W.skinning=I.skinning,W.morphTargets=I.morphTargets,W.morphNormals=I.morphNormals,W.morphColors=I.morphColors,W.morphTargetsCount=I.morphTargetsCount,W.numClippingPlanes=I.numClippingPlanes,W.numIntersection=I.numClipIntersection,W.vertexAlphas=I.vertexAlphas,W.vertexTangents=I.vertexTangents,W.toneMapping=I.toneMapping}function ou(S,I,W,B,k){I.isScene!==!0&&(I=at),zt.resetTextureUnits();const gt=I.fog,Rt=B.isMeshStandardMaterial||B.isMeshLambertMaterial||B.isMeshPhongMaterial?I.environment:null,pt=tt===null?R.outputColorSpace:tt.isXRRenderTarget===!0?tt.texture.colorSpace:ie.workingColorSpace,Et=B.isMeshStandardMaterial||B.isMeshLambertMaterial&&!B.envMap||B.isMeshPhongMaterial&&!B.envMap,Lt=T.get(B.envMap||Rt,Et),Yt=B.vertexColors===!0&&!!W.attributes.color&&W.attributes.color.itemSize===4,te=!!W.attributes.tangent&&(!!B.normalMap||B.anisotropy>0),Ct=!!W.morphAttributes.position,ee=!!W.morphAttributes.normal,Se=!!W.morphAttributes.color;let pe=Hn;B.toneMapped&&(tt===null||tt.isXRRenderTarget===!0)&&(pe=R.toneMapping);const fe=W.morphAttributes.position||W.morphAttributes.normal||W.morphAttributes.color,Oe=fe!==void 0?fe.length:0,Pt=wt.get(B),Ve=A.state.lights;if(xe===!0&&(nt===!0||S!==j)){const _e=S===j&&B.id===V;Z.setState(B,S,_e)}let le=!1,mi=!1;B.version===Pt.__version?Pt.needsLights&&Pt.lightsStateVersion!==Ve.state.version||k.isBatchedMesh&&Pt.batching===!1||!k.isBatchedMesh&&Pt.batching===!0||k.isBatchedMesh&&Pt.batchingColor===!0&&k._colorsTexture===null||k.isBatchedMesh&&Pt.batchingColor===!1&&k._colorsTexture!==null||k.isInstancedMesh&&Pt.instancing===!1||!k.isInstancedMesh&&Pt.instancing===!0||k.isSkinnedMesh&&Pt.skinning===!1||!k.isSkinnedMesh&&Pt.skinning===!0||k.isInstancedMesh&&Pt.instancingColor===!0&&k.instanceColor===null||k.isInstancedMesh&&Pt.instancingColor===!1&&k.instanceColor!==null||k.isInstancedMesh&&Pt.instancingMorph===!0&&k.morphTexture===null||k.isInstancedMesh&&Pt.instancingMorph===!1&&k.morphTexture!==null||Pt.envMap!==Lt||B.fog===!0&&Pt.fog!==gt||Pt.numClippingPlanes!==void 0&&(Pt.numClippingPlanes!==Z.numPlanes||Pt.numIntersection!==Z.numIntersection)||Pt.vertexAlphas!==Yt||Pt.vertexTangents!==te||Pt.morphTargets!==Ct||Pt.morphNormals!==ee||Pt.morphColors!==Se||Pt.morphTargetsCount!==Oe||Pt.numLightProbeGrids!==ol(A.state.lightProbeGridArray)?le=!0:(Pt.outputColorSpace!==pt||Pt.toneMapping!==pe)&&(mi=!0):(le=!0,Pt.__version=B.version);let Be=Pt.currentProgram;(le===!0||mi===!0)&&(Be=mi===!0?au(B,I,k,pt,pe):fs(B,I,k),U&&B.isNodeMaterial&&U.onUpdateProgram(B,Be,Pt));let qs=!1,Kn=!1,gi=!1;const ae=Be.getUniforms(),De=Pt.uniforms;if(it.useProgram(Be.program)&&(qs=!0,Kn=!0,gi=!0),B.id!==V&&(V=B.id,Kn=!0),qs||j!==S){it.buffers.depth.getReversed()&&S.reversedDepth!==!0&&(S._reversedDepth=!0,S.updateProjectionMatrix()),ae.setValue(P,"projectionMatrix",S.projectionMatrix),ae.setValue(P,"viewMatrix",S.matrixWorldInverse);const Ce=ae.map.cameraPosition;Ce!==void 0&&Ce.setValue(P,xt.setFromMatrixPosition(S.matrixWorld)),Ht.logarithmicDepthBuffer&&ae.setValue(P,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(B.isMeshPhongMaterial||B.isMeshToonMaterial||B.isMeshLambertMaterial||B.isMeshBasicMaterial||B.isMeshStandardMaterial||B.isShaderMaterial)&&ae.setValue(P,"isOrthographic",S.isOrthographicCamera===!0),j!==S&&(j=S,Kn=!0,gi=!0)}if(Pt.needsLights&&(Ve.state.sunShadowMap.length>0&&ae.setValue(P,"sunShadowMap",Ve.state.sunShadowMap,zt),Ve.state.directionalShadowMap.length>0&&ae.setValue(P,"directionalShadowMap",Ve.state.directionalShadowMap,zt),Ve.state.spotShadowMap.length>0&&ae.setValue(P,"spotShadowMap",Ve.state.spotShadowMap,zt),Ve.state.pointShadowMap.length>0&&ae.setValue(P,"pointShadowMap",Ve.state.pointShadowMap,zt)),k.isSkinnedMesh){ae.setOptional(P,k,"bindMatrix"),ae.setOptional(P,k,"bindMatrixInverse");const _e=k.skeleton;_e&&(_e.boneTexture===null&&_e.computeBoneTexture(),ae.setValue(P,"boneTexture",_e.boneTexture,zt))}k.isBatchedMesh&&(ae.setOptional(P,k,"batchingTexture"),ae.setValue(P,"batchingTexture",k._matricesTexture,zt),ae.setOptional(P,k,"batchingIdTexture"),ae.setValue(P,"batchingIdTexture",k._indirectTexture,zt),ae.setOptional(P,k,"batchingColorTexture"),k._colorsTexture!==null&&ae.setValue(P,"batchingColorTexture",k._colorsTexture,zt));const on=W.morphAttributes;if((on.position!==void 0||on.normal!==void 0||on.color!==void 0)&&$.update(k,W,Be),(Kn||Pt.receiveShadow!==k.receiveShadow)&&(Pt.receiveShadow=k.receiveShadow,ae.setValue(P,"receiveShadow",k.receiveShadow)),(B.isMeshStandardMaterial||B.isMeshLambertMaterial||B.isMeshPhongMaterial)&&B.envMap===null&&I.environment!==null&&(De.envMapIntensity.value=I.environmentIntensity),De.dfgLUT!==void 0&&(De.dfgLUT.value=wg()),Kn){if(ae.setValue(P,"toneMappingExposure",R.toneMappingExposure),Pt.needsLights&&lu(De,gi),gt&&B.fog===!0&&ct.refreshFogUniforms(De,gt),ct.refreshMaterialUniforms(De,B,Mt,It,A.state.transmissionRenderTarget[S.id]),Pt.needsLights&&Pt.numLightProbeGrids>0){const _e=E;let Ce=0;for(const Pn of A.state.lightProbeGridArray)Pn.texture!==null&&(_e.textures[Ce]=Pn.texture,_e.min[Ce]=Pn.boundingBox.min,_e.max[Ce]=Pn.boundingBox.max,_e.resolution[Ce]=Pn.resolution,Ce++);for(const Pn in _e)_e[Pn].length=Ce;De.probesSH.value=_e.textures,De.probesMin.value=_e.min,De.probesMax.value=_e.max,De.probesResolution.value=_e.resolution}Or.upload(P,ll(Pt),De,zt)}if(B.isShaderMaterial&&B.uniformsNeedUpdate===!0&&(Or.upload(P,ll(Pt),De,zt),B.uniformsNeedUpdate=!1),B.isSpriteMaterial&&ae.setValue(P,"center",k.center),ae.setValue(P,"modelViewMatrix",k.modelViewMatrix),ae.setValue(P,"normalMatrix",k.normalMatrix),ae.setValue(P,"modelMatrix",k.matrixWorld),B.uniformsGroups!==void 0){const _e=B.uniformsGroups;for(let Ce=0,Pn=_e.length;Ce<Pn;Ce++){const ul=_e[Ce];Ut.update(ul,Be),Ut.bind(ul,Be)}}return Be}function lu(S,I){S.ambientLightColor.needsUpdate=I,S.lightProbe.needsUpdate=I,S.sunLights.needsUpdate=I,S.sunLightShadows.needsUpdate=I,S.directionalLights.needsUpdate=I,S.directionalLightShadows.needsUpdate=I,S.pointLights.needsUpdate=I,S.pointLightShadows.needsUpdate=I,S.spotLights.needsUpdate=I,S.spotLightShadows.needsUpdate=I,S.rectAreaLights.needsUpdate=I,S.hemisphereLights.needsUpdate=I}function cu(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return Y},this.getActiveMipmapLevel=function(){return F},this.getRenderTarget=function(){return tt},this.setRenderTargetTextures=function(S,I,W){const B=wt.get(S);B.__autoAllocateDepthBuffer=S.resolveDepthBuffer===!1,B.__autoAllocateDepthBuffer===!1&&(B.__useRenderToTexture=!1),wt.get(S.texture).__webglTexture=I,wt.get(S.depthTexture).__webglTexture=B.__autoAllocateDepthBuffer?void 0:W,B.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(S,I){const W=wt.get(S);W.__webglFramebuffer=I,W.__useDefaultFramebuffer=I===void 0},this.setRenderTarget=function(S,I=0,W=0){tt=S,Y=I,F=W;let B=null,k=!1,gt=!1;if(S){const pt=wt.get(S);if(pt.__useDefaultFramebuffer!==void 0){it.bindFramebuffer(P.FRAMEBUFFER,pt.__webglFramebuffer),et.copy(S.viewport),Tt.copy(S.scissor),Ot=S.scissorTest,it.viewport(et),it.scissor(Tt),it.setScissorTest(Ot),V=-1;return}else if(pt.__webglFramebuffer===void 0)zt.setupRenderTarget(S);else if(pt.__hasExternalTextures)zt.rebindTextures(S,wt.get(S.texture).__webglTexture,wt.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){const Yt=S.depthTexture;if(pt.__boundDepthTexture!==Yt){if(Yt!==null&&wt.has(Yt)&&(S.width!==Yt.image.width||S.height!==Yt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");zt.setupDepthRenderbuffer(S)}}const Et=S.texture;(Et.isData3DTexture||Et.isDataArrayTexture||Et.isCompressedArrayTexture)&&(gt=!0);const Lt=wt.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(Lt[I])?B=Lt[I][W]:B=Lt[I],k=!0):S.samples>0&&zt.useMultisampledRTT(S)===!1?B=wt.get(S).__webglMultisampledFramebuffer:Array.isArray(Lt)?B=Lt[W]:B=Lt,et.copy(S.viewport),Tt.copy(S.scissor),Ot=S.scissorTest}else et.copy(Bt).multiplyScalar(Mt).floor(),Tt.copy(Kt).multiplyScalar(Mt).floor(),Ot=oe;if(W!==0&&(B=G),it.bindFramebuffer(P.FRAMEBUFFER,B)&&it.drawBuffers(S,B),it.viewport(et),it.scissor(Tt),it.setScissorTest(Ot),k){const pt=wt.get(S.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+I,pt.__webglTexture,W)}else if(gt){const pt=I;for(let Et=0;Et<S.textures.length;Et++){const Lt=wt.get(S.textures[Et]);P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0+Et,Lt.__webglTexture,W,pt)}}else if(S!==null&&W!==0){const pt=wt.get(S.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,pt.__webglTexture,W)}V=-1};function hl(S){const I=wt.get(S);return(I.__readFormat!==S.format||I.__readType!==S.type)&&(I.__readFormat=S.format,I.__readType=S.type,I.__formatReadable=Ht.textureFormatReadable(S.format),I.__typeReadable=Ht.textureTypeReadable(S.type)),I}this.readRenderTargetPixels=function(S,I,W,B,k,gt,Rt,pt=0){if(!(S&&S.isWebGLRenderTarget)){ce("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Et=wt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Rt!==void 0&&(Et=Et[Rt],Array.isArray(Et)&&(Et=Et[0])),Et){it.bindFramebuffer(P.FRAMEBUFFER,Et);try{const Lt=S.textures[pt],Yt=Lt.format,te=Lt.type;S.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+pt);const Ct=hl(Lt);if(Ct.__formatReadable===!1){ce("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(Ct.__typeReadable===!1){ce("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}I>=0&&I<=S.width-B&&W>=0&&W<=S.height-k&&P.readPixels(I,W,B,k,lt.convert(Yt),lt.convert(te),gt)}finally{const Lt=tt!==null?wt.get(tt).__webglFramebuffer:null;it.bindFramebuffer(P.FRAMEBUFFER,Lt)}}},this.readRenderTargetPixelsAsync=async function(S,I,W,B,k,gt,Rt,pt=0){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Et=wt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Rt!==void 0&&(Et=Et[Rt],Array.isArray(Et)&&(Et=Et[0])),Et)if(I>=0&&I<=S.width-B&&W>=0&&W<=S.height-k){it.bindFramebuffer(P.FRAMEBUFFER,Et);const Lt=S.textures[pt],Yt=Lt.format,te=Lt.type;S.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+pt);const Ct=hl(Lt);if(Ct.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(Ct.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const ee=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,ee),P.bufferData(P.PIXEL_PACK_BUFFER,gt.byteLength,P.STREAM_READ),P.readPixels(I,W,B,k,lt.convert(Yt),lt.convert(te),0),P.bindBuffer(P.PIXEL_PACK_BUFFER,null);const Se=tt!==null?wt.get(tt).__webglFramebuffer:null;it.bindFramebuffer(P.FRAMEBUFFER,Se);const pe=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await Wu(P,pe,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,ee),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,gt),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),P.deleteBuffer(ee),P.deleteSync(pe),gt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(S,I=null,W=0){const B=Math.pow(2,-W),k=Math.floor(S.image.width*B),gt=Math.floor(S.image.height*B),Rt=I!==null?I.x:0,pt=I!==null?I.y:0;zt.setTexture2D(S,0),P.copyTexSubImage2D(P.TEXTURE_2D,W,0,0,Rt,pt,k,gt),it.unbindTexture()},this.copyTextureToTexture=function(S,I,W=null,B=null,k=0,gt=0){let Rt,pt,Et,Lt,Yt,te,Ct,ee,Se;const pe=S.isCompressedTexture?S.mipmaps[gt]:S.image;if(W!==null)Rt=W.max.x-W.min.x,pt=W.max.y-W.min.y,Et=W.isBox3?W.max.z-W.min.z:1,Lt=W.min.x,Yt=W.min.y,te=W.isBox3?W.min.z:0;else{const ae=Math.pow(2,-k);Rt=Math.floor(pe.width*ae),pt=Math.floor(pe.height*ae),S.isDataArrayTexture?Et=pe.depth:S.isData3DTexture?Et=Math.floor(pe.depth*ae):Et=1,Lt=0,Yt=0,te=0}B!==null?(Ct=B.x,ee=B.y,Se=B.z):(Ct=0,ee=0,Se=0);const fe=lt.convert(I.format),Oe=lt.convert(I.type);let Pt;I.isData3DTexture?(zt.setTexture3D(I,0),Pt=P.TEXTURE_3D):I.isDataArrayTexture||I.isCompressedArrayTexture?(zt.setTexture2DArray(I,0),Pt=P.TEXTURE_2D_ARRAY):(zt.setTexture2D(I,0),Pt=P.TEXTURE_2D),it.activeTexture(P.TEXTURE0),it.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,I.flipY),it.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,I.premultiplyAlpha),it.pixelStorei(P.UNPACK_ALIGNMENT,I.unpackAlignment);const Ve=it.getParameter(P.UNPACK_ROW_LENGTH),le=it.getParameter(P.UNPACK_IMAGE_HEIGHT),mi=it.getParameter(P.UNPACK_SKIP_PIXELS),Be=it.getParameter(P.UNPACK_SKIP_ROWS),qs=it.getParameter(P.UNPACK_SKIP_IMAGES);it.pixelStorei(P.UNPACK_ROW_LENGTH,pe.width),it.pixelStorei(P.UNPACK_IMAGE_HEIGHT,pe.height),it.pixelStorei(P.UNPACK_SKIP_PIXELS,Lt),it.pixelStorei(P.UNPACK_SKIP_ROWS,Yt),it.pixelStorei(P.UNPACK_SKIP_IMAGES,te);const Kn=S.isDataArrayTexture||S.isData3DTexture,gi=I.isDataArrayTexture||I.isData3DTexture;if(S.isDepthTexture){const ae=wt.get(S),De=wt.get(I),on=wt.get(ae.__renderTarget),_e=wt.get(De.__renderTarget);it.bindFramebuffer(P.READ_FRAMEBUFFER,on.__webglFramebuffer),it.bindFramebuffer(P.DRAW_FRAMEBUFFER,_e.__webglFramebuffer);for(let Ce=0;Ce<Et;Ce++)Kn&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,wt.get(S).__webglTexture,k,te+Ce),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,wt.get(I).__webglTexture,gt,Se+Ce)),P.blitFramebuffer(Lt,Yt,Lt+Rt,Yt+pt,Ct,ee,Ct+Rt,ee+pt,P.DEPTH_BUFFER_BIT,P.NEAREST);it.bindFramebuffer(P.READ_FRAMEBUFFER,null),it.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(k!==0||S.isRenderTargetTexture||wt.has(S)){const ae=wt.get(S),De=wt.get(I);it.bindFramebuffer(P.READ_FRAMEBUFFER,D),it.bindFramebuffer(P.DRAW_FRAMEBUFFER,H);for(let on=0;on<Et;on++)Kn?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,ae.__webglTexture,k,te+on):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,ae.__webglTexture,k),gi?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,De.__webglTexture,gt,Se+on):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,De.__webglTexture,gt),k!==0?P.blitFramebuffer(Lt,Yt,Lt+Rt,Yt+pt,Ct,ee,Ct+Rt,ee+pt,P.COLOR_BUFFER_BIT,P.NEAREST):gi?P.copyTexSubImage3D(Pt,gt,Ct,ee,Se+on,Lt,Yt,Rt,pt):P.copyTexSubImage2D(Pt,gt,Ct,ee,Lt,Yt,Rt,pt);it.bindFramebuffer(P.READ_FRAMEBUFFER,null),it.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else gi?S.isDataTexture||S.isData3DTexture?P.texSubImage3D(Pt,gt,Ct,ee,Se,Rt,pt,Et,fe,Oe,pe.data):I.isCompressedArrayTexture?P.compressedTexSubImage3D(Pt,gt,Ct,ee,Se,Rt,pt,Et,fe,pe.data):P.texSubImage3D(Pt,gt,Ct,ee,Se,Rt,pt,Et,fe,Oe,pe):S.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,gt,Ct,ee,Rt,pt,fe,Oe,pe.data):S.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,gt,Ct,ee,pe.width,pe.height,fe,pe.data):P.texSubImage2D(P.TEXTURE_2D,gt,Ct,ee,Rt,pt,fe,Oe,pe);it.pixelStorei(P.UNPACK_ROW_LENGTH,Ve),it.pixelStorei(P.UNPACK_IMAGE_HEIGHT,le),it.pixelStorei(P.UNPACK_SKIP_PIXELS,mi),it.pixelStorei(P.UNPACK_SKIP_ROWS,Be),it.pixelStorei(P.UNPACK_SKIP_IMAGES,qs),gt===0&&I.generateMipmaps===!0&&I.mipmapsAutoUpdate===!0&&P.generateMipmap(Pt),it.unbindTexture()},this.initRenderTarget=function(S){wt.get(S).__webglFramebuffer===void 0&&zt.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?zt.setTextureCube(S,0):S.isData3DTexture?zt.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?zt.setTexture2DArray(S,0):zt.setTexture2D(S,0),it.unbindTexture()},this.resetState=function(){Y=0,F=0,tt=null,it.reset(),ht.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return gn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const e=this.getContext();e.drawingBufferColorSpace=ie._getDrawingBufferColorSpace(t),e.unpackColorSpace=ie._getUnpackColorSpace()}}const lc=2,Ag=.75,Rg=.1,Cg=48,_r=.001,Pg=.12,Lg=.35,Dg=1,cc=4,Ig=10.5,Ng=10,Ug=18,Fg=.06,Og=.2,Bg=.15,zg=.11,kg={step:.07,jump:.08,wallJump:.08,land:.06,slideStart:.12,slideEnd:.12,wallRunStart:.1,wallRunEnd:.1,vault:.2,mantle:.2,respawn:.3,checkpoint:.3,finish:1,click:.03},On=s=>s<0?0:s>1?1:s,Xi=(s,t=0)=>Number.isFinite(s)?s:t,xr=s=>1+(Math.random()*2-1)*s,hc=s=>440*Math.pow(2,(s-69)/12),uc=s=>Math.pow(On(s),1.6);let Ra=null;function Gg(){if(Ra)return Ra;const s=2049,t=new Float32Array(s),e=.7,n=.27;for(let i=0;i<s;i++){const r=i/(s-1)*2-1,a=Math.abs(r),o=a<=e?a:e+n*Math.tanh((a-e)/n);t[i]=r<0?-o:o}return Ra=t,t}function Hg(s,t){const e=s.length,n=e+t,i=new Float32Array(n);let r=2654435769;const a=()=>{r=r+1831565813>>>0;let p=r;return p=Math.imul(p^p>>>15,p|1),p^=p+Math.imul(p^p>>>7,p|61),((p^p>>>14)>>>0)/4294967296};let o=0,l=0,c=0,h=0,d=0,u=0,m=0;for(let p=0;p<n;p++){const f=a()*2-1;o=.99886*o+f*.0555179,l=.99332*l+f*.0750759,c=.969*c+f*.153852,h=.8665*h+f*.3104856,d=.55*d+f*.5329522,u=-.7616*u-f*.016898,i[p]=o+l+c+h+d+u+m+f*.5362,m=f*.115926}let g=0;for(let p=0;p<e;p++){let f=i[p];if(p<t){const M=p/t*(Math.PI/2);f=f*Math.sin(M)+i[e+p]*Math.cos(M)}s[p]=f,g+=f*f}const x=.3/Math.sqrt(g/e||1);for(let p=0;p<e;p++)s[p]=s[p]*x}function dc(s,t,e){if(s.setValueAtTime(_r,t),e.shape){for(const[n,i]of e.shape)s.exponentialRampToValueAtTime(Math.max(_r,i*e.gain),t+n);return}s.exponentialRampToValueAtTime(Math.max(_r,e.gain),t+(e.attack??.004)),s.exponentialRampToValueAtTime(_r,t+e.dur)}class Vg{constructor(t,e,n){this.ctx=t,this.noiseBuffer=e,this.destination=n}ctx;noiseBuffer;destination;now=0;voices=0;pan(t){if(Math.abs(t)<.005)return this.destination;const e=this.ctx.createStereoPanner();return e.pan.value=t,e.connect(this.destination),e}noise(t,e,n,i){const r=this.ctx,a=this.now+t,o=r.createBufferSource();o.buffer=this.noiseBuffer;const l=r.createBiquadFilter();l.type=e.type,l.Q.value=e.q??.7,l.frequency.setValueAtTime(e.f0,a),e.f1!==void 0&&l.frequency.exponentialRampToValueAtTime(e.f1,a+(e.sweep??n.dur));const c=r.createGain();dc(c.gain,a,n),o.connect(l),l.connect(c),c.connect(i),o.start(a,Math.random()*Ag),o.stop(a+n.dur+.04),this.track(o,l,c)}tone(t,e,n,i){const r=this.ctx,a=this.now+t,o=r.createOscillator();o.type=e.type,o.frequency.setValueAtTime(e.f0,a),e.f1!==void 0&&o.frequency.exponentialRampToValueAtTime(e.f1,a+(e.sweep??n.dur));const l=r.createGain();return dc(l.gain,a,n),o.connect(l),l.connect(i),o.start(a),o.stop(a+n.dur+.04),this.track(o,l),o}track(t,...e){this.voices++,t.onended=()=>{this.voices--,t.disconnect();for(const n of e)n.disconnect()}}}class Si{constructor(t,e,n){this.param=t,this.timeConstant=e,this.minStep=n}param;timeConstant;minStep;last=Number.NaN;set(t,e,n=!1){t!==this.last&&(t!==0&&Math.abs(t-this.last)<this.minStep||(this.last=t,n?(this.param.cancelScheduledValues(e),this.param.setValueAtTime(t,e)):this.param.setTargetAtTime(t,e,this.timeConstant)))}}function Ss(s){return typeof AudioContext<"u"&&s instanceof AudioContext}class Wg{externalContext;ctx=null;synth=null;master=null;loops=null;sources=[];nodes=[];volume;paused=!1;hidden=!1;disposed=!1;unsupported=!1;resuming=!1;resumeCooldown=0;stepSide=1;lastAt={};constructor(t,e){this.volume=On(Xi(t,1)),this.externalContext=e??null}unlock(){if(!(this.disposed||this.unsupported)){if(!this.ctx)try{this.build(this.externalContext??this.createContext())}catch(t){this.unsupported=!0,this.teardown(),console.warn("AudioManager: Web Audio is unavailable, running silent.",t);return}this.resumeContext()}}setVolume(t){this.volume=On(Xi(t,this.volume)),this.master&&this.ctx&&this.master.gain.setTargetAtTime(uc(this.volume),this.ctx.currentTime,.015)}setPaused(t){this.paused=t,t&&this.silenceLoops(!1)}update(t,e){const n=this.ctx,i=this.loops;if(!n||!i||this.disposed)return;const r=n.currentTime;if(this.watchContext(Xi(t)),this.paused||e.paused||this.hidden){this.silenceLoops(!1);return}const a=Math.max(0,Xi(e.horizontalSpeed)),o=Xi(e.verticalSpeed),l=On((a-cc)/(Ig-cc)),c=On((-o-Ng)/Ug);i.windGain.set(Fg*Math.pow(l,1.4)+Og*Math.pow(c,1.2),r),i.windCutoff.set(320+900*l+1500*c,r);const h=e.sliding?Bg*(.35+.65*On(a/11)):0;i.slideGain.set(h,r),e.sliding&&i.slideCentre.set(650+140*Math.min(a,14),r);const d=e.wallRunning?zg*(.55+.45*On(a/10)):0;i.wallGain.set(d,r),e.wallRunning&&(i.wallCentre.set(1300+90*Math.min(a,14),r),i.wallRate.set(11+1.5*Math.min(a,14),r))}handleEvent(t){if(this.synth)switch(t.type){case"jump":this.playJump();break;case"wallJump":this.playWallJump();break;case"land":this.playLand(t.impact);break;case"step":this.playStep(t.sprint);break;case"slideStart":this.playSlideStart();break;case"slideEnd":this.playSlideEnd();break;case"wallRunStart":this.playWallRunStart(t.side);break;case"wallRunEnd":this.playWallRunEnd();break;case"vault":this.playVault();break;case"mantle":this.playMantle();break;case"respawn":this.playRespawn();break}}dispose(){if(this.disposed)return;this.disposed=!0;const t=this.ctx;this.teardown(),t&&t!==this.externalContext&&Ss(t)&&t.state!=="closed"&&t.close().catch(()=>{})}createContext(){const t=typeof AudioContext<"u"?AudioContext:globalThis.webkitAudioContext;if(!t)throw new Error("AudioContext is not supported");return new t({latencyHint:"interactive"})}build(t){this.ctx=t;const e=t.createGain();e.gain.value=uc(this.volume);const n=t.createDynamicsCompressor();n.threshold.value=-8,n.knee.value=8,n.ratio.value=14,n.attack.value=.003,n.release.value=.15;const i=t.createWaveShaper();i.curve=Gg(),e.connect(n),n.connect(i),i.connect(t.destination),this.master=e,this.nodes.push(e,n,i);const r=Math.round(t.sampleRate*lc),a=t.createBuffer(1,r,t.sampleRate);Hg(a.getChannelData(0),Math.round(t.sampleRate*Rg)),this.synth=new Vg(t,a,e),this.loops=this.buildLoops(t,a,e),typeof document<"u"&&(this.hidden=document.hidden,document.addEventListener("visibilitychange",this.onVisibilityChange))}buildLoops(t,e,n){const i=this.filter(t,"highpass",70,.5),r=this.filter(t,"lowpass",320,.6),a=this.gain(t,1),o=this.gain(t,0);this.link(this.loopSource(t,e),i,r,a,o,n),this.lfo(t,.23,.22,a.gain),this.lfo(t,.41,90,r.frequency);const l=this.filter(t,"bandpass",900,1.1),c=this.gain(t,.75),h=this.gain(t,0);this.link(this.loopSource(t,e),l,c,h,n),this.lfo(t,27,.25,c.gain);const d=this.filter(t,"bandpass",1800,2.4),u=this.gain(t,.55),m=this.gain(t,0),g=t.createStereoPanner();this.nodes.push(g),this.link(this.loopSource(t,e),d,u,m,g,n);const x=this.lfo(t,14,.45,u.gain);return{windGain:new Si(o.gain,.15,4e-4),windCutoff:new Si(r.frequency,.2,6),slideGain:new Si(h.gain,.025,5e-4),slideCentre:new Si(l.frequency,.06,10),wallGain:new Si(m.gain,.03,5e-4),wallCentre:new Si(d.frequency,.08,15),wallRate:new Si(x.frequency,.1,.3),wallPanner:g}}filter(t,e,n,i){const r=t.createBiquadFilter();return r.type=e,r.frequency.value=n,r.Q.value=i,this.nodes.push(r),r}gain(t,e){const n=t.createGain();return n.gain.value=e,this.nodes.push(n),n}loopSource(t,e){const n=t.createBufferSource();return n.buffer=e,n.loop=!0,n.start(0,Math.random()*lc),this.sources.push(n),n}lfo(t,e,n,i){const r=t.createOscillator();r.frequency.value=e;const a=this.gain(t,n);return r.connect(a),a.connect(i),r.start(),this.sources.push(r),r}link(...t){for(let e=0;e<t.length-1;e++)t[e].connect(t[e+1])}teardown(){typeof document<"u"&&document.removeEventListener("visibilitychange",this.onVisibilityChange);for(const t of this.sources){try{t.stop()}catch{}t.disconnect()}for(const t of this.nodes)t.disconnect();this.sources.length=0,this.nodes.length=0,this.master=null,this.synth=null,this.loops=null,this.ctx=null}resumeContext(){const t=this.ctx;!t||!Ss(t)||t.state==="running"||t.state==="closed"||(this.resuming=!0,t.resume().catch(()=>{}).finally(()=>{this.resuming=!1}))}watchContext(t){const e=this.ctx;!e||this.hidden||this.resuming||!Ss(e)||e.state==="running"||(this.resumeCooldown-=t,this.resumeCooldown<=0&&(this.resumeCooldown=Dg,this.resumeContext()))}onVisibilityChange=()=>{const t=this.ctx;!t||document.hidden===this.hidden||(this.hidden=document.hidden,this.hidden?(this.silenceLoops(!0),Ss(t)&&t.state==="running"&&t.suspend().catch(()=>{})):this.resumeContext())};silenceLoops(t){const e=this.ctx,n=this.loops;if(!e||!n)return;const i=e.currentTime;n.windGain.set(0,i,t),n.slideGain.set(0,i,t),n.wallGain.set(0,i,t)}begin(t,e=!1){const n=this.ctx,i=this.synth;if(!n||!i||this.hidden||Ss(n)&&n.state!=="running"&&!this.resuming||!e&&i.voices>=Cg)return null;const r=n.currentTime;return r-(this.lastAt[t]??-1/0)<kg[t]?null:(this.lastAt[t]=r,i.now=r,i)}playStep(t){const e=this.begin("step");if(!e)return;this.stepSide=-this.stepSide;const n=e.pan(this.stepSide*Pg),i=1.45*xr(.18),r=xr(.1);t?(e.noise(0,{type:"bandpass",f0:2600*r,q:.9},{gain:.05*i,dur:.035,attack:.002},n),e.noise(0,{type:"lowpass",f0:560*r},{gain:.14*i,dur:.07,attack:.002},n),e.tone(0,{type:"sine",f0:150*r,f1:52,sweep:.06},{gain:.17*i,dur:.1,attack:.002},n)):(e.noise(0,{type:"bandpass",f0:2200*r,q:.8},{gain:.03*i,dur:.05,attack:.004},n),e.noise(0,{type:"lowpass",f0:400*r},{gain:.09*i,dur:.09,attack:.004},n),e.tone(0,{type:"sine",f0:115*r,f1:50,sweep:.08},{gain:.11*i,dur:.13,attack:.004},n))}playJump(){const t=this.begin("jump");if(!t)return;const e=t.pan(0),n=xr(.06);t.noise(0,{type:"bandpass",f0:500*n,f1:2600*n,q:1.1},{gain:.16,dur:.26,attack:.07},e),t.noise(.01,{type:"bandpass",f0:1200,q:.8},{gain:.06,dur:.09,attack:.02},e),t.tone(0,{type:"sine",f0:105,f1:60,sweep:.08},{gain:.09,dur:.12,attack:.003},e)}playWallJump(){const t=this.begin("wallJump");if(!t)return;const e=t.pan(0),n=xr(.06);t.noise(0,{type:"bandpass",f0:800*n,f1:4200*n,q:1.8},{gain:.18,dur:.2,attack:.035},e),t.noise(0,{type:"bandpass",f0:3e3,q:.7},{gain:.12,dur:.14,shape:[[.004,1],[.04,.25],[.065,.8],[.14,0]]},e),t.tone(0,{type:"sine",f0:135,f1:62,sweep:.07},{gain:.13,dur:.12,attack:.003},e),t.noise(.02,{type:"bandpass",f0:1300,q:.8},{gain:.06,dur:.08,attack:.015},e)}playLand(t){const e=Math.min(30,Math.max(0,Xi(t)));if(e<1.2)return;const n=this.begin("land");if(!n)return;const i=n.pan(0),r=e<3?.07*Math.pow(e/3,2):.07+.93*Math.pow(Math.min(1,(e-3)/22),.85);if(n.tone(0,{type:"sine",f0:135-45*r,f1:38,sweep:.1+.12*r},{gain:.04+.4*r,dur:.16+.34*r,attack:.003},i),n.noise(0,{type:"lowpass",f0:900-350*r,f1:180,q:.7},{gain:.03+.28*r,dur:.1+.2*r,attack:.003},i),n.noise(0,{type:"bandpass",f0:2e3,q:.8},{gain:.015+.04*r,dur:.035,attack:.002},i),e>8){const o=.04+.14*On((e-8)/17);n.noise(0,{type:"bandpass",f0:2400,q:.7},{gain:o,dur:.07,attack:.002},i),n.noise(.03,{type:"bandpass",f0:3100,q:.7},{gain:o*.7,dur:.06,attack:.002},i),n.noise(.07,{type:"bandpass",f0:1900,q:.7},{gain:o*.5,dur:.08,attack:.002},i)}if(e>14){const a=On((e-14)/11);n.tone(0,{type:"sine",f0:52,f1:34,sweep:.3},{gain:.08+.2*a,dur:.45,attack:.004},i)}}playSlideStart(){const t=this.begin("slideStart");if(!t)return;const e=t.pan(0);t.noise(0,{type:"bandpass",f0:3200,f1:1400,q:.9},{gain:.17,dur:.22,attack:.012},e),t.noise(0,{type:"highpass",f0:2500},{gain:.07,dur:.16,shape:[[.006,1],[.05,.3],[.08,.7],[.16,0]]},e),t.tone(0,{type:"sine",f0:120,f1:55,sweep:.07},{gain:.12,dur:.11,attack:.003},e),t.noise(0,{type:"lowpass",f0:500},{gain:.09,dur:.1,attack:.003},e)}playSlideEnd(){const t=this.begin("slideEnd");if(!t)return;const e=t.pan(0);t.noise(0,{type:"bandpass",f0:2400,q:.6},{gain:.05,dur:.18,attack:.05},e),t.tone(.05,{type:"sine",f0:95,f1:55,sweep:.06},{gain:.06,dur:.1,attack:.004},e)}playWallRunStart(t){const e=this.begin("wallRunStart");if(!e)return;const n=t*Lg,i=this.loops;i&&this.ctx&&i.wallPanner.pan.setTargetAtTime(n,this.ctx.currentTime,.04);const r=e.pan(n);e.noise(0,{type:"bandpass",f0:1500,f1:800,q:1},{gain:.17,dur:.09,attack:.003},r),e.tone(0,{type:"sine",f0:160,f1:70,sweep:.07},{gain:.15,dur:.12,attack:.003},r),e.noise(.03,{type:"highpass",f0:2200},{gain:.05,dur:.12,attack:.01},r)}playWallRunEnd(){const t=this.begin("wallRunEnd");if(!t)return;const e=this.loops,n=e&&this.ctx?e.wallPanner.pan.value:0,i=t.pan(n);t.noise(0,{type:"bandpass",f0:1300,q:1},{gain:.09,dur:.07,attack:.003},i),t.tone(0,{type:"sine",f0:130,f1:65,sweep:.06},{gain:.08,dur:.1,attack:.003},i),t.noise(.02,{type:"bandpass",f0:2600,q:.7},{gain:.045,dur:.1,attack:.02},i)}playVault(){const t=this.begin("vault");if(!t)return;const e=t.pan(0);t.noise(0,{type:"bandpass",f0:3400,q:.5},{gain:.08,dur:.32,shape:[[.03,1],[.07,.35],[.12,.9],[.18,.3],[.24,.5],[.32,0]]},e),t.noise(.06,{type:"bandpass",f0:1700,f1:900,q:.9},{gain:.17,dur:.07,attack:.002},e),t.tone(.06,{type:"sine",f0:140,f1:65,sweep:.07},{gain:.14,dur:.11,attack:.003},e),t.tone(.28,{type:"sine",f0:110,f1:60,sweep:.06},{gain:.07,dur:.09,attack:.003},e)}playMantle(){const t=this.begin("mantle");if(!t)return;const e=t.pan(0);t.noise(0,{type:"bandpass",f0:1500,f1:800,q:1},{gain:.17,dur:.08,attack:.002},e),t.tone(0,{type:"sine",f0:150,f1:68,sweep:.07},{gain:.14,dur:.12,attack:.003},e),t.noise(.05,{type:"bandpass",f0:2400,q:.6},{gain:.08,dur:.45,shape:[[.05,1],[.1,.4],[.18,.8],[.26,.3],[.34,.6],[.45,0]]},e),t.noise(.14,{type:"bandpass",f0:1e3,q:.7},{gain:.07,dur:.14,attack:.04},e),t.noise(.22,{type:"bandpass",f0:1900,q:.7},{gain:.08,dur:.09,attack:.004},e),t.tone(.46,{type:"sine",f0:110,f1:55,sweep:.07},{gain:.11,dur:.12,attack:.004},e),t.noise(.46,{type:"lowpass",f0:420},{gain:.07,dur:.09,attack:.004},e)}playRespawn(){const t=this.begin("respawn");if(!t)return;const e=t.pan(0);t.noise(0,{type:"lowpass",f0:160,f1:2400,sweep:.55,q:.9},{gain:.2,dur:.78,shape:[[.52,1],[.78,0]]},e),t.tone(0,{type:"sine",f0:62,f1:104,sweep:.6},{gain:.16,dur:.95,shape:[[.45,1],[.95,0]]},e),t.tone(0,{type:"triangle",f0:124,f1:208,sweep:.6},{gain:.04,dur:.8,shape:[[.5,1],[.8,0]]},e)}playCheckpoint(){const t=this.begin("checkpoint",!0);if(!t)return;const e=t.pan(0);this.chimeNote(t,0,88,.15,e),this.chimeNote(t,.11,95,.15,e)}playFinish(){const t=this.begin("finish",!0);if(!t)return;const e=t.pan(0),n=[72,76,79,84,88,91];for(let l=0;l<n.length;l++)this.chimeNote(t,l*.085,n[l],.085,e,.9+l*.08);const i=[84,88,91,96];for(let l=0;l<i.length;l++)this.chimeNote(t,.55,i[l],.07,e,1.4);const r=t.ctx.createBiquadFilter();r.type="lowpass",r.Q.value=.7,r.frequency.setValueAtTime(500,t.now),r.frequency.exponentialRampToValueAtTime(2200,t.now+1.1),r.frequency.exponentialRampToValueAtTime(900,t.now+2.2),r.connect(e);const a={gain:.035,dur:2.2,shape:[[.9,1],[1.4,.75],[2.2,0]]},o=[60,64,67];for(let l=0;l<o.length;l++){const c=hc(o[l]),h=t.tone(0,{type:"sawtooth",f0:c*.997},a,r);t.tone(0,{type:"sawtooth",f0:c*1.003},a,r),l===0&&h.addEventListener("ended",()=>r.disconnect(),{once:!0})}}playUiClick(){const t=this.begin("click",!0);if(!t)return;const e=t.pan(0);t.noise(0,{type:"bandpass",f0:3800,q:2.2},{gain:.1,dur:.025,attack:.001},e),t.tone(0,{type:"sine",f0:2100,f1:1500,sweep:.02},{gain:.05,dur:.04,attack:.001},e),t.tone(0,{type:"sine",f0:700,f1:420,sweep:.03},{gain:.035,dur:.035,attack:.001},e)}chimeNote(t,e,n,i,r,a=.7){const o=hc(n),l={gain:i,dur:a,attack:.004};t.tone(e,{type:"sine",f0:o},l,r),t.tone(e,{type:"sine",f0:o*1.0018},{...l,gain:i*.55},r),t.tone(e,{type:"triangle",f0:o},{gain:i*.3,dur:a*.8,attack:.004},r),t.tone(e,{type:"sine",f0:o*3.01},{gain:i*.18,dur:a*.35,attack:.002},r)}}const ni=1/120,Yh=.1,qh=4,Ti={mouseSensitivity:1,reduceMotion:!1,volume:.7},Jr={settings:"rooftopflow.settings.v1",bestTime:"rooftopflow.best.v1"},Xg=.0022,fc=89*Math.PI/180,J={halfWidth:.3,standHeight:1.8,slideHeight:.85,eyeStand:1.64,eyeSlide:.6,stepHeight:.4,runSpeed:6.2,sprintSpeed:9.5,momentumBonus:1.2,momentumBuildRate:.45,momentumDecayRate:1.2,backwardsFactor:.65,groundAccel:42,groundDecel:38,overspeedDecel:7,crouchSpeed:3.2,gravity:27,fallGravityMult:1.28,jumpSpeed:9,jumpCutMult:.45,airAccel:13,coyoteTime:.12,jumpBuffer:.13,landFrictionImpact:9,landFrictionMax:.3,landRollRetain:.97,slideMinSpeed:5.2,slideBoost:.9,slideFriction:5.2,slideEndSpeed:2.9,slideCooldown:.25,slideSteer:2.2,slideJumpSpeed:8.4,slideBuffer:.25,wallRunMinSpeed:6,wallRunSpeed:9,wallRunReach:.85,wallRunGravity:6,wallRunMaxRise:2,wallRunMaxTime:1.8,wallRunAirBudget:2.6,wallJumpAway:6,wallJumpUp:8.2,wallRunMinHeight:.5,wallRunDetachGrace:.12,vaultMinTop:.4,vaultMaxTop:1.4,vaultMaxDepth:2.6,vaultReach:1,vaultReachPerSpeed:.07,vaultDuration:.44,vaultExitSpeed:6.5,mantleMinTop:.5,mantleMaxTop:1.75,mantleReach:.55,mantleDuration:.58,mantleExitSpeed:4,mantleCooldown:.35,killBelowRoute:34},Ge={baseFov:72,maxFovBoost:15,fovSpeedMin:6.5,fovSpeedMax:12,bobWalkAmp:.018,bobSprintAmp:.036,strafeRoll:2.3*Math.PI/180,wallRunRoll:13*Math.PI/180,reducedMotionScale:.2,near:.05,far:2500},pc=400;class Yg{constructor(t){this.target=t}target;onLockChange=null;onLockError=null;onRestartKey=null;locked=!1;enabled=!1;unlockedLook=!1;sim=null;held=new Set;jumpEdge=!1;slideEdge=!1;vaultEdge=!1;lookX=0;lookY=0;attached=!1;attach(){this.attached||(this.attached=!0,window.addEventListener("keydown",this.onKeyDown),window.addEventListener("keyup",this.onKeyUp),window.addEventListener("blur",this.onBlur),document.addEventListener("mousemove",this.onMouseMove),document.addEventListener("pointerlockchange",this.onLockChanged),document.addEventListener("pointerlockerror",this.onLockFailed),document.addEventListener("contextmenu",this.onContextMenu))}detach(){this.attached&&(this.attached=!1,window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("keyup",this.onKeyUp),window.removeEventListener("blur",this.onBlur),document.removeEventListener("mousemove",this.onMouseMove),document.removeEventListener("pointerlockchange",this.onLockChanged),document.removeEventListener("pointerlockerror",this.onLockFailed),document.removeEventListener("contextmenu",this.onContextMenu),document.pointerLockElement===this.target&&document.exitPointerLock())}requestLock(){const t=this.target,e=()=>{try{t.requestPointerLock()}catch{this.onLockError?.()}};try{const n=t.requestPointerLock({unadjustedMovement:!0});n&&typeof n.catch=="function"&&n.catch(e)}catch{e()}}exitLock(){document.pointerLockElement&&document.exitPointerLock()}clear(){this.held.clear(),this.jumpEdge=!1,this.slideEdge=!1,this.vaultEdge=!1,this.lookX=0,this.lookY=0}consumeLook(t){t.x=this.lookX,t.y=this.lookY,this.lookX=0,this.lookY=0}poll(){if(this.sim){const a=this.sim;return{moveX:a.moveX??0,moveY:a.moveY??0,sprint:a.sprint??!1,jumpHeld:a.jumpHeld??!1,slideHeld:a.slideHeld??!1,jumpPressed:a.jumpPressed??!1,slidePressed:a.slidePressed??!1,vaultPressed:a.vaultPressed??!1}}const t=this.held,e=t.has("KeyD")||t.has("ArrowRight")?1:0,n=t.has("KeyA")||t.has("ArrowLeft")?1:0,i=t.has("KeyW")||t.has("ArrowUp")?1:0,r=t.has("KeyS")||t.has("ArrowDown")?1:0;return{moveX:e-n,moveY:i-r,sprint:t.has("ShiftLeft")||t.has("ShiftRight"),jumpHeld:t.has("Space"),slideHeld:t.has("ControlLeft")||t.has("ControlRight")||t.has("KeyC"),jumpPressed:this.jumpEdge,slidePressed:this.slideEdge,vaultPressed:this.vaultEdge}}consumeEdges(){this.jumpEdge=!1,this.slideEdge=!1,this.vaultEdge=!1}onKeyDown=t=>{if(!this.enabled)return;const e=t.code;if(qg(e)&&t.preventDefault(),!t.repeat)switch(this.held.add(e),e){case"Space":this.jumpEdge=!0;break;case"ControlLeft":case"ControlRight":case"KeyC":this.slideEdge=!0;break;case"KeyE":this.vaultEdge=!0;break;case"KeyR":this.onRestartKey?.();break}};onKeyUp=t=>{this.held.delete(t.code)};onBlur=()=>{this.clear()};onMouseMove=t=>{!this.enabled||!this.locked&&!this.unlockedLook||Math.abs(t.movementX)>pc||Math.abs(t.movementY)>pc||(this.lookX+=t.movementX,this.lookY+=t.movementY)};onLockChanged=()=>{this.locked=document.pointerLockElement===this.target,this.locked?this.unlockedLook=!1:this.clear(),this.onLockChange?.(this.locked)};onLockFailed=()=>{this.onLockError?.()};onContextMenu=t=>{this.locked&&t.preventDefault()}}function qg(s){switch(s){case"Space":case"KeyW":case"KeyA":case"KeyS":case"KeyD":case"KeyE":case"KeyC":case"KeyR":case"ShiftLeft":case"ShiftRight":case"ControlLeft":case"ControlRight":case"ArrowUp":case"ArrowDown":case"ArrowLeft":case"ArrowRight":case"Tab":return!0;default:return!1}}const Yi=(s,t,e,n)=>s+(t-s)*(1-Math.exp(-e*n)),Kg=(s,t,e)=>{const n=Math.min(1,Math.max(0,(e-s)/(t-s)));return n*n*(3-2*n)};class Zg{camera;reduceMotion=!1;fov=Ge.baseFov;bobAmp=0;strafeRoll=0;wallRoll=0;landOffset=0;landVel=0;pitchKick=0;rollKick=0;constructor(t){this.camera=new dn(Ge.baseFov,t,Ge.near,Ge.far),this.camera.rotation.order="YXZ"}setAspect(t){this.camera.aspect=t,this.camera.updateProjectionMatrix()}reset(){this.bobAmp=0,this.strafeRoll=0,this.wallRoll=0,this.landOffset=0,this.landVel=0,this.pitchKick=0,this.rollKick=0,this.fov=Ge.baseFov}handleEvents(t){const e=this.motionScale;for(const n of t)switch(n.type){case"land":{const i=Math.min(1,n.impact/22);n.impact>2.5&&(this.landVel-=(1.2+i*5.2)*e),this.pitchKick-=i*.018*e;break}case"jump":this.landVel-=.55*e,this.pitchKick+=.012*e;break;case"wallJump":this.landVel+=.4*e,this.rollKick+=.05*e;break;case"vault":case"mantle":this.landVel-=.6*e;break;case"wallRunStart":this.rollKick+=n.side*-.02*e;break}}update(t,e){const n=this.motionScale,i=this.camera,r=e.horizontalSpeed,a=23,o=Math.max(1,Math.ceil(t/(1/120))),l=t/o;for(let L=0;L<o;L++)this.landVel+=(-230*this.landOffset-a*this.landVel)*l,this.landOffset+=this.landVel*l;this.landOffset=Math.max(-.2*1.4,Math.min(.08,this.landOffset)),this.pitchKick=Yi(this.pitchKick,0,9,t),this.rollKick=Yi(this.rollKick,0,7,t);const h=e.mode==="ground"&&e.grounded&&r>.8?(e.sprinting?Ge.bobSprintAmp:Ge.bobWalkAmp)*Math.min(1,r/4.5):0;this.bobAmp=Yi(this.bobAmp,h,9,t);const d=e.stridePhase,u=-Math.cos(d*2)*this.bobAmp*n,m=Math.sin(d)*this.bobAmp*.7*n;let g=J.eyeStand+(J.eyeSlide-J.eyeStand)*e.crouchAmount,x=0,p=0;if(e.actionKind){const L=Math.sin(Math.PI*e.actionProgress);e.actionKind==="vault"?(g-=.16*L*n,x-=.13*L*n,p=.035*L*n):(g-=.05*L*n,x-=.07*L*n)}const f=-e.moveInput.x*Ge.strafeRoll*Math.min(1,r/6)*(e.grounded?1:.6);this.strafeRoll=Yi(this.strafeRoll,f,10,t);const M=-e.wallSide*Ge.wallRunRoll;this.wallRoll=Yi(this.wallRoll,M,7,t);const b=(this.strafeRoll+this.wallRoll+this.rollKick+p)*n,E=Math.sin(e.yaw),A=Math.cos(e.yaw),_=-E;i.position.set(e.position.x+A*m,e.position.y+g+u+this.landOffset*n,e.position.z+_*m),i.rotation.set(e.pitch+x+this.pitchKick,e.yaw,b);const y=Ge.maxFovBoost*Kg(Ge.fovSpeedMin,Ge.fovSpeedMax,r),N=e.mode==="slide"?3:0,R=Ge.baseFov+(y+N)*(this.reduceMotion?.25:1);this.fov=Yi(this.fov,R,5,t),Math.abs(i.fov-this.fov)>.01&&(i.fov=this.fov,i.updateProjectionMatrix()),i.updateMatrixWorld()}get motionScale(){return this.reduceMotion?Ge.reducedMotionScale:1}}function Kh(s,t=!1){const e=s[0].index!==null,n=new Set(Object.keys(s[0].attributes)),i=new Set(Object.keys(s[0].morphAttributes)),r={},a={},o=s[0].morphTargetsRelative,l=new nn;l.morphTargetsRelative=o;let c=0;for(let h=0;h<s.length;++h){const d=s[h];let u=0,m=0;if(e!==(d.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const g in d.attributes){if(!n.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+g+'" attribute exists among all geometries, or in none of them.'),null;r[g]===void 0&&(r[g]=[]),r[g].push(d.attributes[g]),u++}if(u!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(o!==d.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const g in d.morphAttributes){if(!i.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(d.morphAttributes[g].length!==s[0].morphAttributes[g].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+g+'" morph attribute.'),null;a[g]===void 0&&(a[g]=[]),a[g].push(d.morphAttributes[g]),m++}if(m!==i.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(t){let g;if(e)g=d.index.count;else if(d.attributes.position!==void 0)g=d.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,g,h),c+=g}}if(e){let h=0;const d=[];for(let u=0;u<s.length;++u){const m=s[u].index;for(let g=0;g<m.count;++g)d.push(m.getX(g)+h);h+=s[u].attributes.position.count}l.setIndex(d)}for(const h in r){const d=mc(r[h]);if(!d)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,d)}for(const h in a){const d=a[h][0].length;if(d!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let u=0;u<d;++u){const m=[];for(let x=0;x<a[h].length;++x)m.push(a[h][x][u]);const g=mc(m);if(!g)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(g)}}}return l}function mc(s){let t,e,n,i=-1,r=0;for(let c=0;c<s.length;++c){const h=s[c];if(t===void 0&&(t=h.array.constructor),t!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=h.itemSize),e!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(i===-1&&(i=h.gpuType),i!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*e}const a=new t(r),o=new Tn(a,e,n);let l=0;for(let c=0;c<s.length;++c){const h=s[c];if(h.isInterleavedBufferAttribute){const d=l/e;for(let u=0,m=h.count;u<m;u++)for(let g=0;g<e;g++){const x=h.getComponent(u,g);o.setComponent(u+d,g,x)}}else a.set(h.array,l);l+=h.count*e}return i!==void 0&&(o.gpuType=i),o}const{clamp:Qe,lerp:ge,smoothstep:ii,degToRad:ts}=Qu,Ca=0,rn=1,vr=0,Mr=1,Pa=2,La=3,Sr=4,gc=5,yr=6,$g=16,Jg=.25,Qg=.1,_c=Math.PI*2,xc=.34,Da=.3,vc=.46,Mc=.45,Fn=.075,jg=.095,t_=.2,e_=-.19,n_=-.02,i_=.088,s_=.03,Qo=.095,Zh=-Qo/2+.02,r_=Zh-Qo/2,Ia=.046,Sc=.036,yc=-.044,Na=14541804,ys=16251131,a_=3093307,o_=14951198,l_=Math.tan(ts(Ge.baseFov/2)),c_=16/9;class vn{constructor(t=0){this.x=t}x;v=0;step(t,e,n){const i=this.x-t,r=Math.exp(-e*n),a=(this.v+e*i)*n;return this.v=(this.v-e*a)*r,this.x=t+(i+a)*r,this.x}}const h_=new O(0,1,0),Mn=new O,Es=new O,Ec=new O,Ie=new O,Er=new O;function bc(s,t,e,n,i,r,a){Mn.subVectors(t,s);let o=Mn.length();o<1e-5?(Mn.set(0,0,-1),o=1e-5):Mn.divideScalar(o),o=Qe(o,Math.abs(e-n)+.01,(e+n)*.998),a.copy(s).addScaledVector(Mn,o);const l=(e*e-n*n+o*o)/(2*o),c=Math.sqrt(Math.max(0,e*e-l*l));Es.copy(i).addScaledVector(Mn,-i.dot(Mn)),Es.lengthSq()<1e-8&&Es.set(0,1,0).addScaledVector(Mn,-Mn.y),Es.normalize(),r.copy(s).addScaledVector(Mn,l).addScaledVector(Es,c)}function br(s,t,e){s.position.copy(t),Ec.subVectors(e,t).normalize(),s.quaternion.setFromUnitVectors(h_,Ec)}class Do{x=0;y=0;z=0;pitch=0;yawIn=0;roll=0;curl=0;thumb=0;set(t,e,n,i,r,a,o,l){return this.x=t,this.y=e,this.z=n,this.pitch=i,this.yawIn=r,this.roll=a,this.curl=o,this.thumb=l,this}clear(){return this.set(0,0,0,0,0,0,0,0)}addScaled(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.pitch+=t.pitch*e,this.yawIn+=t.yawIn*e,this.roll+=t.roll*e,this.curl+=t.curl*e,this.thumb+=t.thumb*e,this}scale(t){return this.set(this.x*t,this.y*t,this.z*t,this.pitch*t,this.yawIn*t,this.roll*t,this.curl*t,this.thumb*t)}mix(t,e,n){return this.set(ge(t.x,e.x,n),ge(t.y,e.y,n),ge(t.z,e.z,n),ge(t.pitch,e.pitch,n),ge(t.yawIn,e.yawIn,n),ge(t.roll,e.roll,n),ge(t.curl,e.curl,n),ge(t.thumb,e.thumb,n))}}class wc{x=0;y=0;z=0;pitch=0;roll=0;hipY=0;hipZ=0;set(t,e,n,i,r,a,o){return this.x=t,this.y=e,this.z=n,this.pitch=i,this.roll=r,this.hipY=a,this.hipZ=o,this}clear(){return this.set(0,0,0,0,0,0,0)}addScaled(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.pitch+=t.pitch*e,this.roll+=t.roll*e,this.hipY+=t.hipY*e,this.hipZ+=t.hipZ*e,this}scale(t){return this.set(this.x*t,this.y*t,this.z*t,this.pitch*t,this.roll*t,this.hipY*t,this.hipZ*t)}}const Gn=(s,t,e,n,i,r,a,o)=>new Do().set(s,t,e,n,i,r,a,o),an=Gn(.35,-.29,-.52,.05,.3,1,.45,.35),u_=[0,.18,.4,.62,.82,1],d_=[an,Gn(.24,-.26,-.62,.1,.12,.15,.05,0),Gn(.21,-.34,-.6,-.05,.06,0,0,0),Gn(.23,-.43,-.45,-.1,.05,0,0,0),Gn(.33,-.41,-.3,-.3,0,.45,.2,.1),an],f_=[0,.22,.45,.7,.88,1],p_=[an,Gn(.22,-.02,-.62,.55,.1,.4,.5,.25),Gn(.21,-.2,-.6,.12,.06,.1,.35,.15),Gn(.23,-.4,-.46,-.1,.05,0,0,0),Gn(.32,-.42,-.33,-.3,0,.45,.2,.1),an];function m_(s,t,e,n){let i=0;for(;i<t.length-2&&e>t[i+1];)i++;n.mix(s[i],s[i+1],ii(e,t[i],t[i+1]))}function qi(s,t,e,n){const i=new fi(s,t,e,3,3,3),r=i.getAttribute("position"),a=i.getAttribute("normal"),o=s/2-n,l=t/2-n,c=e/2-n;for(let h=0;h<r.count;h++)Ie.fromBufferAttribute(r,h),Er.set(Math.sign(Ie.x)*o,Math.sign(Ie.y)*l,Math.sign(Ie.z)*c),Ie.set(Math.abs(Ie.x)>s/4?Math.sign(Ie.x):0,Math.abs(Ie.y)>t/4?Math.sign(Ie.y):0,Math.abs(Ie.z)>e/4?Math.sign(Ie.z):0).normalize(),a.setXYZ(h,Ie.x,Ie.y,Ie.z),r.setXYZ(h,Er.x+Ie.x*n,Er.y+Ie.y*n,Er.z+Ie.z*n);return i.deleteAttribute("uv"),i}function jo(s,t){const e=new Nt(t),n=s.getAttribute("position").count,i=new Float32Array(n*3);for(let r=0;r<n;r++)i[r*3]=e.r,i[r*3+1]=e.g,i[r*3+2]=e.b;return s.setAttribute("color",new Tn(i,3)),s}function wr(s,t,e,n){const i=new ui(t,s,e,10,1);return i.translate(0,e/2,0),jo(i,n)}function Ua(s,t){const e=new ks(s,10,7);return e.deleteAttribute("uv"),jo(e,t)}class g_{scene=new qo;hemi=new Lh(14478335,11845846,1.5);sun=new Nh(16773596,2.3);fabric;glove;accent;geometries=[];armRig=new je;arms;legRoot=new je;legs;weights=[];gait=new vn(0);fall=new vn(0);rise=new vn(0);motion=new vn(1);lookDown=new vn(0);legVis=new vn(0);trail=new vn(1);lagX=new vn(0);lagY=new vn(0);time=0;wallPhase=0;phase=0;swing=0;crouch=0;progress=0;wallDir=1;steerDir=1;prevYaw=0;prevPitch=0;hasPrev=!1;disposed=!1;constructor(){this.fabric=new Ke({color:16777215,vertexColors:!0,roughness:.85,metalness:0}),this.glove=new Ke({color:a_,roughness:.55,metalness:.05}),this.accent=new Ke({color:o_,roughness:.5,metalness:0});for(let t=0;t<yr;t++)this.weights.push(new vn(t===vr?1:0));this.sun.position.set(.4,.8,.3).multiplyScalar(10),this.scene.add(this.hemi,this.sun,this.sun.target),this.armRig.matrixAutoUpdate=!1,this.armRig.frustumCulled=!1,this.arms=[this.buildArm(-1),this.buildArm(1)],this.legs=[this.buildLeg(-1),this.buildLeg(1)],this.legRoot.visible=!1,this.scene.add(this.armRig,this.legRoot)}setSunDirection(t){this.sun.position.copy(t).multiplyScalar(10)}update(t,e,n,i){this.disposed||(t=Qe(t,0,Qg),this.advance(t,e,i),this.updateArms(e,n),this.updateLegs(e))}dispose(){if(!this.disposed){this.disposed=!0,this.scene.clear(),this.hemi.dispose(),this.sun.dispose();for(const t of this.geometries)t.dispose();this.geometries.length=0,this.fabric.dispose(),this.glove.dispose(),this.accent.dispose()}}track(t){return this.geometries.push(t),t}mesh(t,e,n){const i=new Fe(t,e);return i.frustumCulled=!1,n.add(i),i}buildArm(t){const e=-t,n=this.mesh(this.track(wr(.066,.056,xc,Na)),this.fabric,this.armRig),i=this.mesh(this.track(Ua(.056,Na)),this.fabric,this.armRig),r=this.mesh(this.track(wr(.056,.043,Da,Na)),this.fabric,this.armRig),a=this.track(new ui(.0485,.0485,.032,12,1)),o=this.mesh(a,this.accent,r);o.position.y=Da-.012;const l=new je;this.armRig.add(l);const c=this.track(qi(i_,s_,Qo,.013).translate(0,0,Zh));this.mesh(c,this.glove,l);const h=[.92,1,.92,.74],d=[],u=[];for(let p=0;p<4;p++){const f=e*(.0323-p*.0215),M=h[p];d.push(qi(.0185,.022,Ia*M,.0085).translate(f,0,-Ia*M*.5)),u.push(qi(.0185,.021,Sc*M,.0085).translate(f,0,-Ia*M-Sc*M*.5-yc))}const m=new je;m.position.set(0,0,r_),l.add(m);const g=new je;g.position.set(0,0,yc),m.add(g),this.mesh(this.track(Tc(d)),this.glove,m),this.mesh(this.track(Tc(u)),this.glove,g);const x=new je;return x.position.set(e*.043,-.002,-.012),l.add(x),this.mesh(this.track(qi(.024,.024,.056,.011).translate(0,0,-.026)),this.glove,x),{side:t,upper:n,elbowBall:i,fore:r,hand:l,fingers:m,tips:g,thumb:x,pose:new Do,scratch:new Do,shoulder:new O,pole:new O(t*.35,-1,.45),elbow:new O,wrist:new O,target:new O}}buildLeg(t){const e=this.mesh(this.track(wr(.088,.066,vc,ys)),this.fabric,this.legRoot),n=this.mesh(this.track(wr(.066,.052,Mc,ys)),this.fabric,this.legRoot),i=this.mesh(this.track(Ua(.088,ys)),this.fabric,this.legRoot),r=this.mesh(this.track(Ua(.068,ys)),this.fabric,this.legRoot),a=new je;this.legRoot.add(a);const o=jo(qi(.1,.082,.268,.032).translate(0,-.004,-.07),ys);this.mesh(this.track(o),this.fabric,a);const l=qi(.106,.03,.286,.013).translate(0,-Fn+.015,-.0735);return this.mesh(this.track(l),this.accent,a),{side:t,thigh:e,shin:n,hipBall:i,kneeBall:r,shoe:a,pose:new wc,scratch:new wc,pole:new O(t*.12,.25,-1),hip:new O,knee:new O,ankle:new O,target:new O}}advance(t,e,n){this.time+=t;let i=vr;e.actionKind==="vault"?i=Sr:e.actionKind==="mantle"?i=gc:e.mode==="air"?i=Mr:e.mode==="slide"?i=Pa:e.mode==="wallrun"?i=La:e.mode==="vault"?i=Sr:e.mode==="mantle"?i=gc:e.grounded||(i=Mr);for(let l=0;l<yr;l++)this.weights[l].step(l===i?1:0,$g,t);e.actionKind!==null&&(this.progress=Qe(e.actionProgress,0,1)),e.wallSide!==0&&(this.wallDir=e.wallSide),Math.abs(e.moveInput.x)>.3&&(this.steerDir=e.moveInput.x>0?1:-1),this.phase=e.stridePhase,this.crouch=Qe(e.crouchAmount,0,1),this.motion.step(n?Jg:1,6,t),this.gait.step(e.horizontalSpeed/J.sprintSpeed,8,t);const r=Qe(this.gait.x,0,1.2);this.swing=r*ii(r,.03,.15),this.fall.step(ii(-e.velocity.y,3,14),6,t),this.rise.step(ii(e.velocity.y,1,8),8,t),this.trail.step(this.steerDir,10,t),this.wallPhase+=t*(5+e.horizontalSpeed*.8),this.lookDown.step(ii(-e.pitch,ts(25),ts(60)),8,t),this.legVis.step(ii(-e.pitch,ts(28),ts(44)),12,t);let a=0,o=0;if(this.hasPrev&&t>1e-4){let l=e.yaw-this.prevYaw;l-=_c*Math.round(l/_c),a=Qe(l/t*.01,-.05,.05),o=Qe(-((e.pitch-this.prevPitch)/t)*.01,-.04,.04)}this.lagX.step(a*this.motion.x,9,t),this.lagY.step(o*this.motion.x,9,t),this.prevYaw=e.yaw,this.prevPitch=e.pitch,this.hasPrev=!0}updateArms(t,e){this.armRig.matrix.copy(e.matrixWorld),this.armRig.matrixWorldNeedsUpdate=!0;const n=Math.tan(ts(e.fov*.5))/l_,i=n*Qe(e.aspect/c_,.75,1.3),r=Math.sin(t.pitch),a=-.2*Math.max(0,r)-.07*this.lookDown.x,o=.07*Math.max(0,r)+.05*this.lookDown.x;for(let l=0;l<2;l++){const c=this.arms[l];this.blendArm(c,l);const h=c.pose,d=c.side;c.shoulder.set(d*t_*i,e_*n,n_),c.target.set(d*(h.x+o)*i+this.lagX.x,(h.y+a)*n+this.lagY.x,h.z),bc(c.shoulder,c.target,xc,Da,c.pole,c.elbow,c.wrist),br(c.upper,c.shoulder,c.elbow),br(c.fore,c.elbow,c.wrist),c.elbowBall.position.copy(c.elbow),c.hand.position.copy(c.wrist),c.hand.rotation.set(h.pitch,d*h.yawIn,-d*h.roll,"YXZ"),c.fingers.rotation.x=-h.curl*1.3,c.tips.rotation.x=-h.curl*1.15,c.thumb.rotation.set(ge(.05,-.55,h.thumb),ge(d*.38,d*-.5,h.thumb),0,"YXZ")}}blendArm(t,e){const n=t.pose.clear(),i=t.scratch;let r=0;for(let a=0;a<yr;a++){const o=Math.max(0,this.weights[a].x);if(!(o<.002)){switch(a){case vr:this.pumpArm(e,i,this.phase,this.swing*this.motion.x,Qe(this.gait.x,0,1));break;case Mr:this.airArm(e,i);break;case Pa:this.slideArm(e,i);break;case La:this.wallArm(e,i);break;case Sr:this.keyedArm(e,i,d_,u_);break;default:this.keyedArm(e,i,p_,f_);break}n.addScaled(i,o),r+=o}}n.scale(r>1e-4?1/r:1)}pumpArm(t,e,n,i,r){const o=(t===rn?1:-1)*Math.sin(n)*i,l=Math.cos(n*2)*i,c=Math.sin(this.time*1.7+t*.9)*(1-Qe(i*1.5,0,1))*this.motion.x;e.x=an.x-.045*o,e.y=an.y+.085*o+.01*l+.006*c,e.z=an.z-.15*o+.004*c,e.pitch=an.pitch+.22*o,e.yawIn=an.yawIn+.2*o,e.roll=an.roll,e.curl=ge(an.curl,.9,r),e.thumb=ge(an.thumb,.8,r)}airArm(t,e){const n=this.fall.x,i=this.rise.x,r=Math.sin(this.time*9+t*2.1)*.008*n*this.motion.x;e.x=.42+.14*n,e.y=-.21+.07*n+.04*i+r,e.z=-.5-.04*n-.04*i,e.pitch=.1+.28*n,e.yawIn=-.1,e.roll=.55-.4*n,e.curl=.3-.2*n,e.thumb=.15}slideArm(t,e){const n=t===rn?1:-1,i=Qe(.5+.5*this.trail.x*n,0,1),r=Math.sin(this.time*31+t*1.7)*.004*i*this.motion.x;e.x=ge(.2,.46,i),e.y=ge(-.23,-.37,i)+r,e.z=ge(-.6,-.4,i),e.pitch=ge(.1,-.3,i),e.yawIn=ge(.3,-.05,i),e.roll=ge(.9,.15,i),e.curl=ge(.55,.12,i),e.thumb=ge(.45,.05,i)}wallArm(t,e){if((t===rn?1:-1)!==this.wallDir){this.pumpArm(t,e,this.wallPhase,.7*this.motion.x,.8);return}const i=this.motion.x;e.x=.5,e.y=-.12+Math.sin(this.time*23)*.006*i,e.z=-.5+Math.sin(this.time*18)*.012*i,e.pitch=.15,e.yawIn=-.45,e.roll=-1.35,e.curl=.15,e.thumb=0}keyedArm(t,e,n,i){const r=t===rn?.03:-.03;m_(n,i,Qe(this.progress+r,0,1),e)}updateLegs(t){const e=this.legVis.x;if(this.legRoot.visible=e>.01,!!this.legRoot.visible){this.legRoot.position.copy(t.position),this.legRoot.position.y-=(1-e)*.12,this.legRoot.rotation.y=t.yaw,this.legRoot.scale.setScalar(.65+.35*e);for(let n=0;n<2;n++){const i=this.legs[n];this.blendLeg(i,n);const r=i.pose,a=i.side;i.hip.set(a*jg,r.hipY,r.hipZ),i.target.set(r.x,r.y,r.z),bc(i.hip,i.target,vc,Mc,i.pole,i.knee,i.ankle),br(i.thigh,i.hip,i.knee),br(i.shin,i.knee,i.ankle),i.hipBall.position.copy(i.hip),i.kneeBall.position.copy(i.knee),i.shoe.position.copy(i.ankle),i.shoe.rotation.set(r.pitch,-a*.1,r.roll,"YXZ")}}}blendLeg(t,e){const n=t.pose.clear(),i=t.scratch;let r=0;for(let a=0;a<yr;a++){const o=Math.max(0,this.weights[a].x);if(!(o<.002)){switch(a){case vr:this.groundLeg(e,i);break;case Mr:this.airLeg(e,i);break;case Pa:this.slideLeg(e,i);break;case La:this.wallLeg(e,i);break;case Sr:this.vaultLeg(e,i);break;default:this.mantleLeg(e,i);break}n.addScaled(i,o),r+=o}}n.scale(r>1e-4?1/r:1)}groundLeg(t,e){const n=t===rn?1:-1,i=this.swing*this.motion.x,r=this.phase+(t===Ca?0:Math.PI),a=Math.sin(r),o=Math.cos(r),l=Math.max(0,o),c=Math.max(0,-a),h=this.crouch;e.x=n*ge(.105,.15,h),e.z=-.02-.4*i*a-.12*h,e.y=Fn+.22*i*l+.2*Math.sin(.75*c*i),e.pitch=a>0?.3*a*i:-.75*c*i,e.roll=0,e.hipY=ge(.96,.52,h),e.hipZ=.04+.07*Qe(this.gait.x,0,1)}airLeg(t,e){const n=t===rn?1:-1,i=this.fall.x,r=1-i,a=Math.sin(this.phase)>0?Ca:rn;t===a?e.set(n*(.11+.06*i),Fn+.02+.3*r+.05*i,-.28+.14*i,-.1+.2*i,0,.96,.04):e.set(n*(.12+.07*i),Fn+.22*r+.02*i,.2-.14*i,-.6+.4*i,0,.96,.04)}slideLeg(t,e){const n=t===rn?1:-1,i=this.trail.x*n>0?0:1;e.set(n*.13,Fn+.03+.04*i,-.82+.1*(1-i),.35,0,.32,.1)}wallLeg(t,e){const n=t===rn?1:-1,i=n===this.wallDir,r=this.wallPhase+(i?0:Math.PI),a=Math.sin(r)*this.motion.x,o=Math.cos(r)*this.motion.x;i?e.set(n*.36,.34+.07*o,-.12-.14*a,0,this.wallDir*1.15,.94,.05):e.set(n*.1,Fn+.22+.06*a,.14+.14*a,-.5,0,.94,.05)}vaultLeg(t,e){const n=t===rn?1:-1,i=Math.sin(Math.PI*this.progress),r=t===(this.steerDir>0?rn:Ca)?1:.4;e.set(n*.12+this.steerDir*.26*i,Fn+.12+.28*i,-.12-.12*i*r,-.3,0,.96-.1*i,.05)}mantleLeg(t,e){const n=this.progress,i=ii(n,.35,.75),r=Math.sin(this.time*14)*.05*(1-ii(n,.35,.55))*this.motion.x;t===rn?e.set(.11,ge(Fn+.05+r,.5,i),ge(-.18,-.34,i),ge(.3,.1,i),0,.96-.2*i,.05):e.set(-.11,Fn+.04-r,-.14+.06*i,.2,0,.96-.2*i,.05)}}function Tc(s){const t=Kh(s);for(const e of s)e.dispose();return t}const wi={enter:0,exit:0};function __(s,t,e,n,i){let r=-1/0,a=1/0;if(Math.abs(e)<1e-6){if(s<=i.minX||s>=i.maxX)return!1}else{let o=(i.minX-s)/e,l=(i.maxX-s)/e;o>l&&([o,l]=[l,o]),r=Math.max(r,o),a=Math.min(a,l)}if(Math.abs(n)<1e-6){if(t<=i.minZ||t>=i.maxZ)return!1}else{let o=(i.minZ-t)/n,l=(i.maxZ-t)/n;o>l&&([o,l]=[l,o]),r=Math.max(r,o),a=Math.min(a,l)}return r>a||a<0?!1:(wi.enter=r,wi.exit=a,!0)}const Fa=.01,x_=.015,Ac=s=>s*s*(3-2*s),bs=s=>s<0?0:s>1?1:s;class v_{constructor(t){this.world=t}world;region={minX:0,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0};hits=[];footprint={minX:0,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0};findWallContacts(t,e){e.length=0;const n=J.halfWidth,i=J.wallRunReach,r=t.pos.x,a=t.pos.z,o=t.pos.y,l=this.region;l.minY=o+.4,l.maxY=o+1.3;for(let c=0;c<4;c++){c<2?(l.minZ=a-n+.05,l.maxZ=a+n-.05,l.minX=c===0?r+n-.05:r-n-i,l.maxX=c===0?r+n+i:r-n+.05):(l.minX=r-n+.05,l.maxX=r+n-.05,l.minZ=c===2?a+n-.05:a-n-i,l.maxZ=c===2?a+n+i:a-n+.05);const h=this.world.query(l,this.hits);let d=null,u=1/0;for(let m=0;m<h.length;m++){const g=h[m];if(!g.wallRun||g.minY>o+.45||g.maxY<o+1.2)continue;let x;switch(c){case 0:x=g.minX-(r+n);break;case 1:x=r-n-g.maxX;break;case 2:x=g.minZ-(a+n);break;default:x=a-n-g.maxZ;break}x<-.12||x>i||x<u&&(u=x,d=g)}d&&e.push({box:d,nx:c===0?-1:c===1?1:0,nz:c===2?-1:c===3?1:0,distance:Math.max(0,u)})}return e}firstBlocker(t,e,n,i){const r=J.halfWidth,a=t.pos.x,o=t.pos.z,l=t.pos.y+J.stepHeight+.02,c=t.pos.y+J.standHeight,h=this.region,d=a+e*i,u=o+n*i;h.minX=Math.min(a,d)-r-.05,h.maxX=Math.max(a,d)+r+.05,h.minZ=Math.min(o,u)-r-.05,h.maxZ=Math.max(o,u)+r+.05,h.minY=l,h.maxY=c;const m=this.world.query(h,this.hits);let g=null;const x=-n,p=e;for(const f of[0,-.22,.22]){const M=a+x*f,b=o+p*f;for(let E=0;E<m.length;E++){const w=m[E];__(M,b,e,n,w)&&(wi.enter<-r||wi.enter>i||(!g||wi.enter<g.enter)&&(g={box:w,enter:wi.enter,exit:wi.exit}))}}return g}findVault(t,e,n,i){const r=J.halfWidth,a=J.vaultReach+i*J.vaultReachPerSpeed,o=this.firstBlocker(t,e,n,a+r);if(!o)return null;const l=t.pos.y,c=o.box.maxY,h=c-l;if(h<J.vaultMinTop||h>J.vaultMaxTop||o.exit-o.enter>J.vaultMaxDepth)return null;const d=t.pos.x,u=t.pos.z,m=o.enter,g=o.exit+r+.1,x=c+.14;if(!t.fitsAt(d+e*g,x,u+n*g,J.standHeight,Fa))return null;const p=.4,f=bs(Math.max(0,m-r-.05)/g),M=bs((p-f)/(1-f)),b={kind:"vault",duration:J.vaultDuration,sx:d,sy:l,sz:u,ex:d+e*g,ey:x,ez:u+n*g,apexY:x,rise:p,fall:2,moveStart:M,ease:0,exitVx:0,exitVz:0},E=Math.max(J.vaultExitSpeed,i*.92);return b.exitVx=e*E,b.exitVz=n*E,this.validate(t,b)?b:null}findMantle(t,e,n,i){const r=J.halfWidth,a=this.firstBlocker(t,e,n,J.mantleReach+r*1.5);if(!a)return null;const o=t.pos.y,l=a.box.maxY,c=l-o;if(c<J.mantleMinTop||c>J.mantleMaxTop||a.enter-r>J.mantleReach)return null;const h=t.pos.x,d=t.pos.z;for(const u of[.18,.38,.6]){const m=a.enter+u+.12,g=h+e*m,x=d+n*m;this.setFootprint(g,x);const p=this.world.groundHeight(this.footprint,l+.02,.3);if(p===null||Math.abs(p-l)>.06||!t.fitsAt(g,p,x,J.standHeight,Fa))continue;const f={kind:"mantle",duration:J.mantleDuration,sx:h,sy:o,sz:d,ex:g,ey:p,ez:x,apexY:l+.1,rise:.5,fall:2,moveStart:.42,ease:.5,exitVx:e*Math.max(J.mantleExitSpeed,i*.45),exitVz:n*Math.max(J.mantleExitSpeed,i*.45)};if(this.validate(t,f))return f}return null}sampleTraversal(t,e,n){const i=bs(e),r=1-t.moveStart,a=r<=1e-6?1:bs((i-t.moveStart)/r),o=a+(Ac(a)-a)*t.ease;n.x=t.sx+(t.ex-t.sx)*o,n.z=t.sz+(t.ez-t.sz)*o;let l;if(i<t.rise){const c=i/t.rise;l=t.sy+(t.apexY-t.sy)*(1-(1-c)*(1-c))}else if(t.fall>=1){const c=bs((i-t.rise)/(1-t.rise));l=t.apexY+(t.ey-t.apexY)*Ac(c)}else if(i<t.fall)l=t.apexY;else{const c=(i-t.fall)/(1-t.fall);l=t.apexY+(t.ey-t.apexY)*c*c}return n.y=l,n}validate(t,e){const n=new O,i=Math.abs(e.apexY-e.sy)+Math.abs(e.ey-e.apexY)+Math.hypot(e.ex-e.sx,e.ez-e.sz),r=Math.min(160,Math.max(28,Math.ceil(i/x_)));for(let a=0;a<=r;a++)if(this.sampleTraversal(e,a/r,n),!t.fitsAt(n.x,n.y,n.z,J.standHeight,Fa))return!1;return!0}setFootprint(t,e){const n=this.footprint,i=J.halfWidth-.02;n.minX=t-i,n.maxX=t+i,n.minZ=e-i,n.maxZ=e+i,n.minY=0,n.maxY=0}}const un=1e-4,ti=8,Oa=4096;function Rc(s,t){return(s+Oa/2)*Oa+(t+Oa/2)}class M_{boxes=[];grid=new Map;nextId=1;stampCounter=0;add(t,e={}){const n={id:this.nextId++,minX:Math.min(t.minX,t.maxX),maxX:Math.max(t.minX,t.maxX),minY:Math.min(t.minY,t.maxY),maxY:Math.max(t.minY,t.maxY),minZ:Math.min(t.minZ,t.maxZ),maxZ:Math.max(t.minZ,t.maxZ),wallRun:e.wallRun===!0,stamp:0};this.boxes.push(n);const i=Math.floor(n.minX/ti),r=Math.floor(n.maxX/ti),a=Math.floor(n.minZ/ti),o=Math.floor(n.maxZ/ti);for(let l=i;l<=r;l++)for(let c=a;c<=o;c++){const h=Rc(l,c);let d=this.grid.get(h);d||(d=[],this.grid.set(h,d)),d.push(n)}return n}query(t,e){e.length=0;const n=++this.stampCounter,i=Math.floor(t.minX/ti),r=Math.floor(t.maxX/ti),a=Math.floor(t.minZ/ti),o=Math.floor(t.maxZ/ti);for(let l=i;l<=r;l++)for(let c=a;c<=o;c++){const h=this.grid.get(Rc(l,c));if(h)for(let d=0;d<h.length;d++){const u=h[d];u.stamp!==n&&(u.stamp=n,t.minX<u.maxX-un&&t.maxX>u.minX+un&&t.minY<u.maxY-un&&t.maxY>u.minY+un&&t.minZ<u.maxZ-un&&t.maxZ>u.minZ+un&&e.push(u))}}return e}scratch=[];isFree(t){return this.query(t,this.scratch).length===0}groundHeight(t,e,n){const i={minX:t.minX,maxX:t.maxX,minZ:t.minZ,maxZ:t.maxZ,minY:e-n,maxY:e+un*4},r=this.query(i,this.scratch);let a=null;for(let o=0;o<r.length;o++){const l=r[o].maxY;l<=e+un*2&&(a===null||l>a)&&(a=l)}return a}get lowestTop(){let t=1/0;for(const e of this.boxes)t=Math.min(t,e.maxY);return t}clear(){this.boxes.length=0,this.grid.clear(),this.nextId=1}}const S_=.18,y_=.05;class E_{constructor(t){this.world=t}world;pos=new O;vel=new O;hullHeight=J.standHeight;grounded=!1;groundY=0;landedImpact=0;blockedX=!1;blockedZ=!1;hitCeiling=!1;hull={minX:0,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0};probeBox={minX:0,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0};hits=[];setPosition(t,e,n){this.pos.set(t,e,n),this.depenetrate(),this.updateGrounded()}setHullHeight(t){this.hullHeight=t}canFit(t){return this.fillHull(this.pos.x,this.pos.y,this.pos.z,t,0),this.world.isFree(this.hull)}fitsAt(t,e,n,i,r=.02){return this.fillHull(t,e,n,i,r),this.world.isFree(this.hull)}move(t,e){this.landedImpact=0,this.blockedX=!1,this.blockedZ=!1,this.hitCeiling=!1,this.depenetrate();const n=this.vel,i=Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z))*t,r=Math.max(1,Math.ceil(i/S_)),a=t/r;for(let o=0;o<r;o++){const l=n.x*a;l!==0&&(this.pos.x+=l,this.resolveHorizontal(!0,l,e));const c=n.z*a;c!==0&&(this.pos.z+=c,this.resolveHorizontal(!1,c,e));const h=n.y*a;h!==0&&(this.pos.y+=h,this.resolveVertical(h))}this.updateGrounded()}updateGrounded(){const t=this.probeBox;t.minX=this.pos.x-J.halfWidth+.02,t.maxX=this.pos.x+J.halfWidth-.02,t.minZ=this.pos.z-J.halfWidth+.02,t.maxZ=this.pos.z+J.halfWidth-.02,t.minY=this.pos.y-y_,t.maxY=this.pos.y+un*2;const e=this.world.query(t,this.hits);let n=-1/0;for(let i=0;i<e.length;i++)e[i].maxY>n&&(n=e[i].maxY);this.grounded=e.length>0&&this.vel.y<=.5,this.grounded&&(this.groundY=n)}distanceToGround(t){const e=this.world.groundHeight({minX:this.pos.x-J.halfWidth+.02,maxX:this.pos.x+J.halfWidth-.02,minZ:this.pos.z-J.halfWidth+.02,maxZ:this.pos.z+J.halfWidth-.02,minY:0,maxY:0},this.pos.y,t);return e===null?1/0:this.pos.y-e}fillHull(t,e,n,i,r){const a=J.halfWidth-r,o=this.hull;o.minX=t-a,o.maxX=t+a,o.minZ=n-a,o.maxZ=n+a,o.minY=e+r*.5,o.maxY=e+i-r*.5}overlapping(){return this.fillHull(this.pos.x,this.pos.y,this.pos.z,this.hullHeight,0),this.world.query(this.hull,this.hits)}resolveHorizontal(t,e,n){let i=this.overlapping();if(i.length===0)return;if(n){let a=-1/0;for(let l=0;l<i.length;l++)a=Math.max(a,i[l].maxY);const o=a-this.pos.y;if(o>un&&o<=J.stepHeight){const l=this.pos.y;if(this.pos.y=a,this.overlapping().length===0)return;this.pos.y=l,i=this.overlapping()}}const r=J.halfWidth;if(t){if(e>0){let a=1/0;for(let o=0;o<i.length;o++)a=Math.min(a,i[o].minX);this.pos.x=a-r}else{let a=-1/0;for(let o=0;o<i.length;o++)a=Math.max(a,i[o].maxX);this.pos.x=a+r}this.vel.x=0,this.blockedX=!0}else{if(e>0){let a=1/0;for(let o=0;o<i.length;o++)a=Math.min(a,i[o].minZ);this.pos.z=a-r}else{let a=-1/0;for(let o=0;o<i.length;o++)a=Math.max(a,i[o].maxZ);this.pos.z=a+r}this.vel.z=0,this.blockedZ=!0}}resolveVertical(t){const e=this.overlapping();if(e.length!==0)if(t<0){let n=-1/0;for(let i=0;i<e.length;i++)n=Math.max(n,e[i].maxY);this.pos.y=n,this.vel.y<0&&(this.landedImpact=Math.max(this.landedImpact,-this.vel.y),this.vel.y=0)}else{let n=1/0;for(let i=0;i<e.length;i++)n=Math.min(n,e[i].minY);this.pos.y=n-this.hullHeight,this.vel.y>0&&(this.vel.y=0),this.hitCeiling=!0}}depenetrate(){for(let t=0;t<6;t++){const e=this.overlapping();if(e.length===0)return;const n=e[0],i=this.hull,r=[{axis:0,amount:n.maxX-i.minX},{axis:1,amount:-(i.maxX-n.minX)},{axis:2,amount:n.maxZ-i.minZ},{axis:3,amount:-(i.maxZ-n.minZ)},{axis:4,amount:n.maxY-i.minY},{axis:5,amount:-(i.maxY-n.minY)}];let a=r[0];for(const l of r)Math.abs(l.amount)<Math.abs(a.amount)&&(a=l);const o=a.amount+Math.sign(a.amount)*un*2;a.axis<=1?this.pos.x+=o:a.axis<=3?this.pos.z+=o:this.pos.y+=o}}}const ws=(s,t,e)=>s<t?t:s>e?e:s,Cc=Math.PI*2*200;class b_{phys;parkour;yaw=0;pitch=0;mode="ground";events=[];hasMoved=!1;view;prevPos=new O;renderPos=new O;coyote=0;jumpBuffer=0;slideBuffer=0;vaultBuffer=0;slideCooldown=0;mantleCooldown=0;jumpCutPending=!1;sprinting=!1;momentum=0;crouchAmount=0;stridePhase=0;wallBox=null;wallNx=0;wallNz=0;wallDirX=0;wallDirZ=0;wallSpeed=0;wallSide=0;wallTime=0;wallLost=0;wallAirTime=0;lockedWalls=new Set;contacts=[];traversal=null;travT=0;travPos=new O;input={moveX:0,moveY:0,sprint:!1,jumpHeld:!1,slideHeld:!1,jumpPressed:!1,slidePressed:!1,vaultPressed:!1};constructor(t){this.phys=new E_(t),this.parkour=new v_(t),this.view={mode:"ground",position:new O,velocity:this.phys.vel,horizontalSpeed:0,yaw:0,pitch:0,grounded:!0,sprinting:!1,wallSide:0,actionProgress:0,actionKind:null,crouchAmount:0,stridePhase:0,moveInput:{x:0,y:0},momentum:0,hullHeight:J.standHeight}}respawn(t){const e=this.phys;e.vel.set(0,0,0),e.hullHeight=J.standHeight,e.setPosition(t.position[0],t.position[1],t.position[2]),e.canFit(J.standHeight)||(e.hullHeight=J.slideHeight),this.yaw=t.yaw,this.pitch=0,this.mode=e.grounded?"ground":"air",this.coyote=e.grounded?J.coyoteTime:0,this.jumpBuffer=0,this.slideBuffer=0,this.vaultBuffer=0,this.slideCooldown=0,this.mantleCooldown=0,this.jumpCutPending=!1,this.sprinting=!1,this.momentum=0,this.crouchAmount=0,this.endWallState(),this.lockedWalls.clear(),this.wallAirTime=0,this.traversal=null,this.travT=0,this.prevPos.copy(e.pos),this.events.push({type:"respawn"})}applyLook(t,e,n){const i=Xg*n;this.yaw-=t*i,this.pitch=ws(this.pitch-e*i,-fc,fc),(this.yaw>Math.PI*4||this.yaw<-Math.PI*4)&&(this.yaw=this.yaw%(Math.PI*2))}fixedUpdate(t,e){this.prevPos.copy(this.phys.pos),this.input=e,(e.moveX!==0||e.moveY!==0||e.jumpPressed)&&(this.hasMoved=!0),this.jumpBuffer=e.jumpPressed?J.jumpBuffer:Math.max(0,this.jumpBuffer-t),this.slideBuffer=e.slidePressed?J.slideBuffer:Math.max(0,this.slideBuffer-t),this.vaultBuffer=e.vaultPressed?.2:Math.max(0,this.vaultBuffer-t),this.slideCooldown=Math.max(0,this.slideCooldown-t),this.mantleCooldown=Math.max(0,this.mantleCooldown-t),this.mode==="vault"||this.mode==="mantle"?this.stepTraversal(t):this.stepMovement(t),this.updateCrouchAmount(t)}getView(t){const e=this.phys,n=this.view;return this.renderPos.copy(this.prevPos).lerp(e.pos,t),n.mode=this.mode,n.position.copy(this.renderPos),n.horizontalSpeed=Math.hypot(e.vel.x,e.vel.z),n.yaw=this.yaw,n.pitch=this.pitch,n.grounded=e.grounded&&this.mode!=="vault"&&this.mode!=="mantle",n.sprinting=this.sprinting&&this.mode==="ground",n.wallSide=this.mode==="wallrun"?this.wallSide:0,n.actionKind=this.traversal?this.traversal.kind:null,n.actionProgress=this.traversal?ws(this.travT,0,1):0,n.crouchAmount=this.crouchAmount,n.stridePhase=this.stridePhase,n.moveInput.x=this.input.moveX,n.moveInput.y=this.input.moveY,n.momentum=this.momentum,n.hullHeight=e.hullHeight,n}get position(){return this.phys.pos}stepMovement(t){const e=this.phys,n=this.input;(this.mode==="ground"||this.mode==="crouch")&&!e.grounded&&(this.mode="air"),this.mode==="slide"&&!e.grounded&&this.endSlide(!0),e.grounded?this.coyote=J.coyoteTime:this.coyote=Math.max(0,this.coyote-t);const i=Math.sin(this.yaw),r=Math.cos(this.yaw),a=-i,o=-r,l=r,c=-i;let h=a*n.moveY+l*n.moveX,d=o*n.moveY+c*n.moveX;const u=Math.hypot(h,d);u>1&&(h/=u,d/=u);const m=Math.min(1,u);this.sprinting=n.sprint&&n.moveY>.1&&this.mode!=="slide"&&this.mode!=="crouch"&&this.mode!=="wallrun";const g=Math.hypot(e.vel.x,e.vel.z);switch(this.updateMomentum(t,g),this.mode){case"ground":case"crouch":this.stepGround(t,h,d,m,a,o,g);break;case"slide":this.stepSlide(t,h,d,m,g);break;case"wallrun":this.stepWallRun(t);break;default:this.stepAir(t,h,d,m,a,o);break}this.updateStride(t)}stepGround(t,e,n,i,r,a,o){const l=this.phys,c=this.input;if(!(this.vaultBuffer>0&&this.tryTraversal(r,a,o,!0))){if(c.slideHeld){if(this.mode==="ground"){if((c.slidePressed||this.slideBuffer>0)&&o>=J.slideMinSpeed&&this.slideCooldown<=0){this.startSlide(r,a,o),this.stepSlide(t,e,n,i,Math.hypot(l.vel.x,l.vel.z));return}o<J.slideMinSpeed&&this.enterCrouch()}}else this.mode==="crouch"&&l.canFit(J.standHeight)?this.leaveCrouch():this.mode==="ground"&&this.growHull();if(this.jumpBuffer>0&&this.mode==="ground"&&this.growHull()){this.doJump(J.jumpSpeed),this.stepAir(t,e,n,i,r,a);return}if(this.mode==="crouch")this.accelerateGround(t,e,n,i,J.crouchSpeed,o);else{let h=this.sprinting?J.sprintSpeed+J.momentumBonus*this.momentum:J.runSpeed;this.input.moveY<0&&(h*=J.backwardsFactor),this.accelerateGround(t,e,n,i,h,o)}l.vel.y-=J.gravity*t,l.move(t,!0),l.grounded||(this.mode="air")}}accelerateGround(t,e,n,i,r,a){const o=this.phys.vel;if(i>.001){const l=e/i,c=n/i,h=r*i;if(a>h+.05){const d=Math.max(h,a-J.overspeedDecel*t),u=o.x/a,m=o.z/a,g=Math.min(1,9*t);let x=u+(l-u)*g,p=m+(c-m)*g;const f=Math.hypot(x,p)||1;x/=f,p/=f,o.x=x*d,o.z=p*d}else{const d=l*h,u=c*h,m=d-o.x,g=u-o.z,x=Math.hypot(m,g),p=J.groundAccel*t;x<=p?(o.x=d,o.z=u):(o.x+=m/x*p,o.z+=g/x*p)}}else if(a>0){const c=Math.max(0,a-J.groundDecel*t)/a;o.x*=c,o.z*=c}}doJump(t){const e=this.phys;e.vel.y=t,e.grounded=!1,this.mode="air",this.jumpCutPending=!0,this.jumpBuffer=0,this.coyote=0,this.events.push({type:"jump"})}stepAir(t,e,n,i,r,a){const o=this.phys,l=this.input,c=o.vel;if(this.jumpBuffer>0&&this.coyote>0&&this.growHull()&&this.doJump(J.jumpSpeed),this.jumpCutPending&&(c.y<=0?this.jumpCutPending=!1:l.jumpHeld||(c.y*=J.jumpCutMult,this.jumpCutPending=!1)),this.growHull(),this.tryStartWallRun(r,a)){this.stepWallRun(t);return}const h=Math.hypot(c.x,c.z);if(this.vaultBuffer>0&&this.tryTraversal(r,a,h,!0)||this.mantleCooldown<=0&&l.moveY>.1&&c.y<3.5&&this.tryTraversal(r,a,h,!1))return;if(i>.001){const u=Math.max(h,J.runSpeed);c.x+=e/i*J.airAccel*i*t,c.z+=n/i*J.airAccel*i*t;const m=Math.hypot(c.x,c.z);m>u&&(c.x*=u/m,c.z*=u/m)}const d=c.y<0?J.gravity*J.fallGravityMult:J.gravity;c.y=Math.max(c.y-d*t,-55),o.move(t,!1),o.grounded&&c.y<=0&&this.land(o.landedImpact)}land(t){const e=this.phys,n=this.input;if(this.mode="ground",this.jumpCutPending=!1,this.wallAirTime=0,this.lockedWalls.clear(),this.events.push({type:"land",impact:t}),t>J.landFrictionImpact){const i=ws((t-J.landFrictionImpact)/12,0,1),a=n.slideHeld||this.slideBuffer>0?J.landRollRetain:1-J.landFrictionMax*i;e.vel.x*=a,e.vel.z*=a}}startSlide(t,e,n){const i=this.phys,r=i.vel;let a=t,o=e;n>.5&&(a=r.x/n,o=r.z/n);const l=J.sprintSpeed+J.momentumBonus+1,c=Math.min(n+J.slideBoost,Math.max(n,l));r.x=a*c,r.z=o*c,this.mode="slide",i.setHullHeight(J.slideHeight),this.slideBuffer=0,this.sprinting=!1,this.events.push({type:"slideStart"})}stepSlide(t,e,n,i,r){const a=this.phys,o=this.input,l=a.vel;if(this.jumpBuffer>0&&a.canFit(J.standHeight)){this.endSlide(!1),this.growHull(),this.doJump(J.slideJumpSpeed),this.slideCooldown=J.slideCooldown,this.stepAir(t,e,n,i,-Math.sin(this.yaw),-Math.cos(this.yaw));return}if(i>.001&&r>.5){const d=l.x+e*J.slideSteer*t,u=l.z+n*J.slideSteer*t,m=Math.hypot(d,u)||1;l.x=d/m*r,l.z=u/m*r}const c=Math.max(0,r-J.slideFriction*t);r>0&&(l.x*=c/r,l.z*=c/r),l.y-=J.gravity*t,a.move(t,!0);const h=Math.hypot(l.x,l.z);if(!a.grounded){this.endSlide(!0),this.mode="air";return}(!o.slideHeld||h<J.slideEndSpeed)&&this.endSlide(!1)}endSlide(t){if(this.mode==="slide"){if(this.events.push({type:"slideEnd"}),this.slideCooldown=J.slideCooldown,t){this.mode="air";return}this.phys.canFit(J.standHeight)?(this.phys.setHullHeight(J.standHeight),this.mode="ground"):this.mode="crouch"}}enterCrouch(){this.mode="crouch",this.phys.setHullHeight(J.slideHeight)}leaveCrouch(){this.phys.setHullHeight(J.standHeight),this.mode="ground"}growHull(){const t=this.phys;return t.hullHeight>=J.standHeight-1e-6?!0:this.mode==="slide"||this.mode==="crouch"?!1:t.canFit(J.standHeight)?(t.setHullHeight(J.standHeight),!0):!1}tryStartWallRun(t,e){const n=this.phys,i=this.input;if(this.wallAirTime>=J.wallRunAirBudget||i.moveY<=.1||n.distanceToGround(J.wallRunMinHeight)<J.wallRunMinHeight)return!1;const r=this.parkour.findWallContacts(n,this.contacts);if(r.length===0)return!1;let a=null,o=-1/0,l=0,c=0,h=0;const d=n.vel.x,u=n.vel.z;for(const p of r){if(this.lockedWalls.has(p.box.id))continue;const f=d*p.nx+u*p.nz;if(f>2)continue;const M=d-f*p.nx,b=u-f*p.nz,E=Math.hypot(M,b);if(E<J.wallRunMinSpeed||t*M+e*b<=0)continue;const w=E-p.distance*4;w>o&&(o=w,a=p,l=M/E,c=b/E,h=E)}if(!a)return!1;this.wallBox=a.box,this.wallNx=a.nx,this.wallNz=a.nz,this.wallDirX=l,this.wallDirZ=c,this.wallSpeed=Math.max(h,J.wallRunSpeed);const m=-a.nx,g=-a.nz,x=m*Math.cos(this.yaw)+g*-Math.sin(this.yaw);return this.wallSide=x>=0?1:-1,this.wallTime=0,this.wallLost=0,this.mode="wallrun",this.jumpCutPending=!1,n.vel.y=Math.min(n.vel.y,J.wallRunMaxRise),this.events.push({type:"wallRunStart",side:this.wallSide}),!0}stepWallRun(t){const e=this.phys,n=this.input,i=e.vel;this.wallTime+=t,this.wallAirTime+=t;const r=this.parkour.findWallContacts(e,this.contacts);let a=!1,o=0;for(const c of r)if(c.box===this.wallBox&&c.nx===this.wallNx&&c.nz===this.wallNz){a=!0,o=c.distance;break}if(this.wallLost=a?0:this.wallLost+t,this.jumpBuffer>0){const c=J.wallJumpAway,h=Math.max(this.wallSpeed,8.5);i.x=this.wallDirX*h+this.wallNx*c,i.z=this.wallDirZ*h+this.wallNz*c,i.y=J.wallJumpUp,this.finishWallRun(!0),this.jumpBuffer=0,this.jumpCutPending=!0,this.events.push({type:"wallJump"});return}if(this.wallLost>J.wallRunDetachGrace||this.wallTime>J.wallRunMaxTime||this.wallAirTime>=J.wallRunAirBudget||n.moveY<=.1){this.finishWallRun(!0),this.stepAirContinue(t);return}const l=a?ws((o-.04)*10,.4,4):0;if(i.x=this.wallDirX*this.wallSpeed-this.wallNx*l,i.z=this.wallDirZ*this.wallSpeed-this.wallNz*l,i.y=ws(i.y-J.wallRunGravity*t,-2.8,J.wallRunMaxRise),e.move(t,!1),e.grounded&&i.y<=.5){this.finishWallRun(!1),this.land(0);return}(e.blockedX||e.blockedZ)&&Math.abs(e.blockedX?this.wallDirX:this.wallDirZ)>.5&&this.finishWallRun(!0)}stepAirContinue(t){const e=this.phys.vel,n=e.y<0?J.gravity*J.fallGravityMult:J.gravity;e.y=Math.max(e.y-n*t,-55),this.phys.move(t,!1),this.phys.grounded&&e.y<=0&&this.land(this.phys.landedImpact)}finishWallRun(t){this.mode==="wallrun"&&(this.wallBox&&this.lockedWalls.add(this.wallBox.id),this.endWallState(),this.events.push({type:"wallRunEnd"}),t&&(this.mode="air"))}endWallState(){this.wallBox=null,this.wallSide=0,this.wallTime=0,this.wallLost=0}tryTraversal(t,e,n,i){const r=this.phys;if(r.hullHeight<J.standHeight-1e-6&&!this.growHull())return!1;let a=null;return i&&(a=this.parkour.findVault(r,t,e,n)),a||(a=this.parkour.findMantle(r,t,e,n)),a?(this.traversal=a,this.travT=0,this.mode=a.kind,this.vaultBuffer=0,this.jumpBuffer=0,this.jumpCutPending=!1,this.sprinting=!1,r.vel.set(a.exitVx*.6,0,a.exitVz*.6),this.events.push({type:a.kind}),!0):!1}stepTraversal(t){const e=this.traversal,n=this.phys;if(!e){this.mode="air";return}this.travT+=t/e.duration;const i=Math.min(1,this.travT);this.parkour.sampleTraversal(e,i,this.travPos),n.pos.copy(this.travPos),n.vel.set(e.exitVx*.6,0,e.exitVz*.6),this.travT>=1&&(n.pos.set(e.ex,e.ey,e.ez),n.vel.set(e.exitVx,0,e.exitVz),e.kind==="mantle"&&(this.mantleCooldown=J.mantleCooldown),this.traversal=null,this.travT=0,n.setHullHeight(J.standHeight),n.updateGrounded(),this.mode=n.grounded?"ground":"air",this.coyote=n.grounded?J.coyoteTime:0)}updateMomentum(t,e){this.sprinting&&e>J.sprintSpeed-1?this.momentum=Math.min(1,this.momentum+J.momentumBuildRate*t):this.mode==="slide"||this.mode==="wallrun"||this.mode==="vault"||this.mode==="mantle"||this.mode==="air"&&e>J.sprintSpeed-1.5||(e<J.runSpeed+.5||!this.sprinting)&&(this.momentum=Math.max(0,this.momentum-J.momentumDecayRate*t))}updateCrouchAmount(t){const n=this.phys.hullHeight<J.standHeight-.01&&this.mode!=="air"?1:0,i=1-Math.exp(-(n>this.crouchAmount?18:11)*t);this.crouchAmount+=(n-this.crouchAmount)*i}updateStride(t){const e=this.phys;if(this.mode!=="ground"||!e.grounded)return;const n=Math.hypot(e.vel.x,e.vel.z);if(n<.6)return;const i=1.6+.32*n,r=this.stridePhase;this.stridePhase+=n*t/i*Math.PI*2,Math.floor(this.stridePhase/Math.PI)!==Math.floor(r/Math.PI)&&this.events.push({type:"step",sprint:this.sprinting}),this.stridePhase>Cc&&(this.stridePhase-=Cc)}}function $h(s){return!Number.isFinite(s)||s<=0?0:Math.floor(s*100+1e-6)}function Br(s){const t=$h(s),e=t%100,n=(t-e)/100,i=n%60;return`${(n-i)/60}:${i<10?"0":""}${i}.${e<10?"0":""}${e}`}function ft(s,t,e){const n=document.createElement(s);return t&&(n.className=t),e!==void 0&&(n.textContent=e),n}function w_(s){return ft("kbd","rf-key",s)}function Jh(s,t){s.replaceChildren();let e=null;t.split(/\{([^{}]+)\}/).forEach((n,i)=>{if(i%2===1){e||(e=ft("span","rf-keys"),s.appendChild(e)),e.appendChild(w_(n.trim()));return}if(n.length===0)return;e=null;const r=n.trim();r&&s.appendChild(ft("span","rf-keytext",r))})}const T_=14,A_=J.sprintSpeed,Ba=64,Pc=1e3,Lc=2200,Dc=Array.from({length:100},(s,t)=>`.${t<10?"0":""}${t}`);function Ic(){return window.matchMedia("(prefers-reduced-motion: reduce)").matches}class R_{rootEl;progressFill;timerWhole;timerCenti;speedValue;speedFill;speedBox;toast;toastCount;toastTime;toastBar;hintEl;flashEl;shownCenti=-1;shownWhole=-1;shownSpeed=-1;shownSpeedStep=-1;shownHot=!1;shownProgress=-1;hintText=null;toastAnims=[];flashAnim=null;constructor(t){this.rootEl=ft("div","rf-hud");const e=ft("div","rf-progress");this.progressFill=ft("div","rf-progress__fill"),e.appendChild(this.progressFill);const n=ft("div","rf-crosshair"),i=ft("div","rf-timer");i.setAttribute("role","timer"),this.timerWhole=document.createTextNode("0:00"),this.timerCenti=document.createTextNode(Dc[0]);const r=ft("span","rf-timer__whole");r.appendChild(this.timerWhole);const a=ft("span","rf-timer__centi");a.appendChild(this.timerCenti),i.append(r,a),this.toast=ft("div","rf-toast"),this.toast.setAttribute("role","status"),this.toastCount=document.createTextNode(""),this.toastTime=document.createTextNode("");const o=ft("span","rf-toast__count");o.appendChild(this.toastCount);const l=ft("span","rf-toast__time");l.appendChild(this.toastTime),this.toastBar=ft("div","rf-toast__bar"),this.toast.append(ft("span","rf-toast__label","CHECKPOINT"),o,l,this.toastBar),this.speedBox=ft("div","rf-speed"),this.speedValue=document.createTextNode("0");const c=ft("span","rf-speed__reading");c.appendChild(this.speedValue),c.appendChild(ft("span","rf-speed__unit","M/S"));const h=ft("div","rf-speed__row");h.append(ft("span","rf-speed__label","SPEED"),c);const d=ft("div","rf-speed__track");this.speedFill=ft("div","rf-speed__fill"),d.appendChild(this.speedFill),this.speedBox.append(h,d),this.hintEl=ft("div","rf-hint"),this.hintEl.setAttribute("aria-live","polite"),this.flashEl=ft("div","rf-flash"),this.rootEl.append(e,n,i,this.toast,this.speedBox,this.hintEl,this.flashEl),t.appendChild(this.rootEl)}setVisible(t){this.rootEl.classList.toggle("is-hidden",!t)}setTimer(t){const e=$h(t);if(e===this.shownCenti)return;this.shownCenti=e;const n=Math.floor(e/100);if(n!==this.shownWhole){this.shownWhole=n;const i=n%60;this.timerWhole.nodeValue=`${(n-i)/60}:${i<10?"0":""}${i}`}this.timerCenti.nodeValue=Dc[e%100]}setSpeed(t){const e=Number.isFinite(t)?Math.max(0,t):0,n=Math.round(e);n!==this.shownSpeed&&(this.shownSpeed=n,this.speedValue.nodeValue=String(n));const i=Math.min(Ba,Math.round(e/T_*Ba));i!==this.shownSpeedStep&&(this.shownSpeedStep=i,this.speedFill.style.transform=`scaleX(${i/Ba})`);const r=e>=A_;r!==this.shownHot&&(this.shownHot=r,this.speedBox.classList.toggle("is-hot",r))}setProgress(t){const e=Number.isFinite(t)?Math.min(1,Math.max(0,t)):0,n=Math.round(e*Pc);n!==this.shownProgress&&(this.shownProgress=n,this.progressFill.style.transform=`scaleX(${n/Pc})`)}showCheckpoint(t,e,n){this.toastCount.nodeValue=`${t} / ${e}`,this.toastTime.nodeValue=Br(n);for(const l of this.toastAnims)l.cancel();const i=Ic(),r=i?"":"translateY(-10px)",a=i?"":"translateY(0)",o=i?"":"translateY(-4px)";this.toastAnims=[this.toast.animate([{opacity:0,transform:`translateX(-50%) ${r}`,easing:"cubic-bezier(0.2, 0.7, 0.2, 1)"},{opacity:1,transform:`translateX(-50%) ${a}`,offset:.09},{opacity:1,transform:`translateX(-50%) ${a}`,offset:.84,easing:"ease-in"},{opacity:0,transform:`translateX(-50%) ${o}`}],{duration:Lc,easing:"linear"}),this.toastBar.animate([{transform:"scaleX(1)"},{transform:"scaleX(0)"}],{duration:Lc,easing:"linear"})]}setHint(t){const e=t===""?null:t;if(e!==this.hintText){if(this.hintText=e,e===null){this.hintEl.classList.remove("is-on");return}Jh(this.hintEl,e),this.hintEl.classList.add("is-on")}}flash(t){this.flashAnim?.cancel();const e=Ic(),n=e?.4:t==="respawn"?.92:1,i=(t==="respawn"?420:1500)*(e?1.6:1);this.flashAnim=this.flashEl.animate([{opacity:0,easing:"ease-out"},{opacity:n,offset:t==="respawn"?.16:.12,easing:"ease-out"},{opacity:0}],{duration:i,easing:"linear"})}dispose(){for(const t of this.toastAnims)t.cancel();this.toastAnims=[],this.flashAnim?.cancel(),this.flashAnim=null,this.rootEl.remove()}}const Ds={min:.2,max:3,step:.05},Is={min:0,max:1,step:.01},C_=[["{W}{A}{S}{D}","Move"],["{Mouse}","Look around"],["{Shift}","Sprint"],["{Space}","Jump (hold = higher)"],["{Ctrl} / {C}","Slide"],["{E}","Vault"],["{R}","Restart from checkpoint"],["{Esc}","Pause"]],P_=["Wall-run by jumping at red-marked walls while sprinting.","Slide under low ducts to keep your speed.","Hold sprint to build momentum."];function Nc(s,t){return Number((Math.round(s/t)*t).toFixed(4))}function Uc(s,t,e){return Math.min(e,Math.max(t,s))}function za(s){const t=Number.isFinite(s.mouseSensitivity)?s.mouseSensitivity:Ti.mouseSensitivity,e=Number.isFinite(s.volume)?s.volume:Ti.volume;return{mouseSensitivity:Uc(Nc(t,Ds.step),Ds.min,Ds.max),reduceMotion:!!s.reduceMotion,volume:Uc(Nc(e,Is.step),Is.min,Is.max)}}function Sn(s,t,e){const n=ft("button",`rf-btn rf-btn--${e}`,s);return n.type="button",n.dataset.action=t,n}function Le(s,t){return s.classList.add("rf-rise"),s.style.setProperty("--i",String(t)),s}class L_{host;rootEl;callbacks;abort=new AbortController;screens={};views=[];settings;current=null;controlsFrom="main";stamp=0;bestRow;bestTime;finishTime;finishBest;finishTag;constructor(t,e,n){this.host=t,this.callbacks=n,this.settings=za(e),this.rootEl=ft("div","rf-menu"),this.rootEl.dataset.backdrop="none",this.rootEl.append(ft("div","rf-backdrop rf-backdrop--side"),ft("div","rf-backdrop rf-backdrop--veil")),this.screens.main=this.buildMain(),this.screens.controls=this.buildControls(),this.screens.pause=this.buildPause(),this.screens.finish=this.buildFinish(),this.rootEl.append(this.screens.main,this.screens.controls,this.screens.pause,this.screens.finish);const{signal:i}=this.abort;this.rootEl.addEventListener("click",this.onClick,{signal:i}),this.rootEl.addEventListener("keydown",this.onKeyDown,{signal:i}),this.syncViews(),this.host.appendChild(this.rootEl)}get isOpen(){return this.current!==null}showMain(t){const e=t!==null&&Number.isFinite(t)&&t>0;this.bestRow.hidden=!e,e&&(this.bestTime.textContent=Br(t)),this.activate("main","side")}showPause(){this.activate("pause","veil")}showFinish(t){this.finishTime.textContent=Br(t.time),this.finishBest.textContent=Br(t.best),this.finishTag.hidden=!t.newBest,this.activate("finish","veil")}hide(){this.stamp++,this.current=null;for(const e of Object.values(this.screens))e.classList.remove("is-active");this.rootEl.dataset.backdrop="none";const t=document.activeElement;t instanceof HTMLElement&&this.rootEl.contains(t)&&t.blur()}setSettings(t){this.settings=za(t),this.syncViews()}dispose(){this.abort.abort(),this.hide(),this.rootEl.remove(),this.views.length=0}activate(t,e,n="[data-autofocus]"){this.stamp++,this.current=t;for(const i of Object.keys(this.screens))this.screens[i].classList.toggle("is-active",i===t);this.rootEl.dataset.backdrop=e,this.screens[t].querySelector(n)?.focus({preventScroll:!0})}openControls(){this.controlsFrom=this.current==="pause"?"pause":"main",this.screens.controls.dataset.from=this.controlsFrom,this.activate("controls",this.controlsFrom==="pause"?"veil":"side")}closeControls(){const t=this.controlsFrom;this.activate(t,t==="pause"?"veil":"side",'[data-action="controls"]')}onClick=t=>{const e=t.target;if(!(e instanceof Element))return;const n=e.closest("button[data-action]");if(n)switch(n.dataset.action){case"start":this.fireAndClose(()=>this.callbacks.onStart());break;case"resume":this.fireAndClose(()=>this.callbacks.onResume());break;case"restart-run":this.fireAndClose(()=>this.callbacks.onRestartRun());break;case"restart-checkpoint":this.fireAndClose(()=>this.callbacks.onRestartCheckpoint());break;case"quit":this.callbacks.onQuitToMenu();break;case"controls":this.openControls();break;case"back":this.closeControls();break}};fireAndClose(t){const e=this.stamp;t(),this.stamp===e&&this.hide()}onKeyDown=t=>{if(t.key!=="ArrowDown"&&t.key!=="ArrowUp")return;const e=t.target;if(!(e instanceof HTMLButtonElement))return;const n=e.closest(".rf-screen");if(!n)return;const i=Array.from(n.querySelectorAll("button[data-action]")),r=i.indexOf(e);if(r<0)return;t.preventDefault();const a=t.key==="ArrowDown"?1:-1;i[(r+a+i.length)%i.length].focus()};onSettingsInput=t=>{this.settings=za({mouseSensitivity:Number(t.sensitivity.input.value),reduceMotion:t.reduce.input.checked,volume:Number(t.volume.input.value)}),this.syncViews(),this.callbacks.onSettingsChange({...this.settings})};createRange(t,e,n){const i=ft("div","rf-setting"),r=ft("label","rf-setting__label",e);r.htmlFor=t;const a=ft("input","rf-range");a.type="range",a.id=t,a.min=String(n.min),a.max=String(n.max),a.step=String(n.step);const o=ft("div","rf-setting__control");o.appendChild(a);const l=ft("span","rf-setting__value");return l.setAttribute("aria-hidden","true"),i.append(r,o,l),{row:i,input:a,out:l}}createSwitch(t,e){const n=ft("div","rf-setting rf-setting--switch"),i=ft("label","rf-setting__label",e);i.htmlFor=t;const r=ft("input","rf-switch__input");r.type="checkbox",r.id=t,r.setAttribute("role","switch");const a=ft("span","rf-switch__track");a.appendChild(ft("span","rf-switch__knob"));const o=ft("label","rf-switch");o.append(r,a);const l=ft("div","rf-setting__control");l.appendChild(o);const c=ft("span","rf-setting__value");return c.setAttribute("aria-hidden","true"),n.append(i,l,c),{row:n,input:r,out:c}}createSettingsBlock(t){const e=this.views.length,n=ft("div",t?"rf-settings rf-settings--stack":"rf-settings");n.setAttribute("role","group"),n.setAttribute("aria-label","Settings");const i=this.createRange(`rf-sens-${e}`,"Mouse sensitivity",Ds),r=this.createSwitch(`rf-reduce-${e}`,"Reduce camera motion"),a=this.createRange(`rf-volume-${e}`,"Volume",Is);n.append(ft("div","rf-settings__title","SETTINGS"),i.row,r.row,a.row);const o={block:n,sensitivity:i,volume:a,reduce:r};return this.views.push(o),n.addEventListener("input",()=>this.onSettingsInput(o),{signal:this.abort.signal}),n}syncViews(){const{mouseSensitivity:t,reduceMotion:e,volume:n}=this.settings;for(const i of this.views)this.syncRange(i.sensitivity,t,Ds,`${t.toFixed(2)}×`),this.syncRange(i.volume,n,Is,`${Math.round(n*100)}%`),i.reduce.input.checked=e,i.reduce.input.setAttribute("aria-checked",String(e)),i.reduce.out.textContent=e?"ON":"OFF"}syncRange(t,e,n,i){const r=String(e);t.input.value!==r&&(t.input.value=r),t.out.textContent=i;const a=(e-n.min)/(n.max-n.min)*100;t.input.style.setProperty("--fill",`${a}%`)}screen(t,e){const n=ft("section",`rf-screen rf-screen--${t}`);return n.setAttribute("role","dialog"),n.setAttribute("aria-modal","true"),n.setAttribute("aria-label",e),n}buildMain(){const t=this.screen("main","Main menu"),e=ft("div","rf-panel rf-panel--main"),n=ft("h1","rf-title"),i=ft("span","rf-title__line");i.append(ft("span",void 0,"FLOW"),ft("i","rf-title__slash")),n.append(ft("span",void 0,"ROOFTOP"),i);const r=ft("p","rf-tagline","Run the rooftops. Never lose momentum.");this.bestRow=ft("div","rf-best"),this.bestRow.hidden=!0,this.bestTime=ft("span","rf-best__time"),this.bestRow.append(ft("span","rf-best__label","BEST"),this.bestTime);const a=Sn("Start game","start","primary");a.dataset.autofocus="";const o=ft("div","rf-actions");o.append(a,Sn("Controls","controls","secondary"));const l=this.createSettingsBlock(!1),c=ft("p","rf-foot","The mouse is captured while you play. Esc pauses.");return e.append(Le(n,0),Le(r,1),Le(this.bestRow,2),Le(o,3),Le(l,4),Le(c,5)),t.appendChild(e),t}buildControls(){const t=this.screen("controls","Controls");t.dataset.from="main";const e=ft("div","rf-panel rf-panel--controls"),n=ft("h2","rf-heading");n.append(ft("i","rf-heading__slash"),document.createTextNode("CONTROLS"));const i=ft("ul","rf-controls");for(const[o,l]of C_){const c=ft("li"),h=ft("span","rf-controls__keys");Jh(h,o),c.append(h,ft("span","rf-controls__action",l)),i.appendChild(c)}const r=ft("ul","rf-tips");for(const o of P_)r.appendChild(ft("li",void 0,o));const a=Sn("Back","back","secondary");return a.dataset.autofocus="",e.append(Le(n,0),Le(i,1),Le(r,2),Le(a,3)),t.appendChild(e),t}buildPause(){const t=this.screen("pause","Paused"),e=ft("div","rf-sheet"),n=ft("h2","rf-heading rf-heading--large");n.append(ft("i","rf-heading__slash"),document.createTextNode("PAUSED"));const i=Sn("Resume","resume","primary");i.dataset.autofocus="";const r=ft("nav","rf-list");r.setAttribute("aria-label","Pause menu"),r.append(i,Sn("Restart from checkpoint","restart-checkpoint","row"),Sn("Restart run","restart-run","row"),Sn("Controls","controls","row"),Sn("Main menu","quit","row"));const a=ft("div","rf-sheet__side");return a.appendChild(this.createSettingsBlock(!0)),e.append(Le(n,0),Le(r,1),Le(a,2)),t.appendChild(e),t}buildFinish(){const t=this.screen("finish","Level complete"),e=ft("div","rf-finish"),n=ft("p","rf-finish__eyebrow");n.append(ft("i","rf-heading__slash"),document.createTextNode("ROOFTOP FLOW"));const i=ft("h2","rf-finish__title","LEVEL COMPLETE");this.finishTime=ft("div","rf-finish__time");const r=ft("div","rf-finish__timeblock");r.append(ft("span","rf-finish__label","YOUR TIME"),this.finishTime),this.finishBest=ft("span","rf-finish__best-time"),this.finishTag=ft("span","rf-tag"),this.finishTag.appendChild(ft("span",void 0,"NEW BEST")),this.finishTag.hidden=!0;const a=ft("div","rf-finish__best");a.append(ft("span","rf-finish__label","BEST"),this.finishBest,this.finishTag);const o=Sn("Restart","restart-run","primary");o.dataset.autofocus="";const l=ft("div","rf-actions");return l.append(o,Sn("Main menu","quit","secondary")),e.append(Le(n,0),Le(i,1),Le(r,2),Le(a,3),Le(l,4)),t.appendChild(e),t}}function Fc(s,t,e,n){return t>=s.minX&&t<=s.maxX&&e>=s.minY&&e<=s.maxY&&n>=s.minZ&&n<=s.maxZ}class D_{constructor(t,e,n){this.start=t,this.specs=e,this.hints=n}start;specs;hints;reachedCount=0;get total(){return this.specs.length}get reached(){return this.reachedCount}get spawn(){return this.reachedCount===0?this.start:this.specs[this.reachedCount-1].spawn}reset(){this.reachedCount=0}update(t,e,n){let i=null;for(let r=this.reachedCount;r<this.specs.length;r++)Fc(this.specs[r].trigger,t,e,n)&&(this.reachedCount=r+1,i=this.specs[r]);return i}hintAt(t,e,n){for(const i of this.hints)if(Fc(i.trigger,t,e,n))return i.text;return null}}const li=-120,yi=li-1,ri=1650,Ns=64,Qh=16,Tr=.9,I_={256:950,128:430},N_=36,U_=22,F_=.45,Ar=3,Oc=8,O_=8,Io=li+345,B_=[{maxSide:48,minSide:19,splitChance:.5},{maxSide:112,minSide:38,splitChance:.6},{maxSide:125,minSide:50,splitChance:.55}],Bc=[16777215,16317180,15725560,16118508,15265525,14936560].map(s=>new Nt(s)),zc=[6003676,4884168,8042220,6074568,8362680,4156326,8962282].map(s=>new Nt(s)),ei=[15330802,14541802,15988216,13621216].map(s=>new Nt(s)),kc=new Nt(16777215),Ts=[14885419,14229290,15746346].map(s=>new Nt(s)),Rr=[16742938,15885084].map(s=>new Nt(s)),z_=new Nt(2781142),Gc=[14032938,14032938,15026219,15527923].map(s=>new Nt(s));function k_(s){let t=s>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}const ai=(s,t,e)=>s+(t-s)*e,jh=s=>s<0?0:s>1?1:s,Hc=(s,t,e)=>{const n=jh((e-s)/(t-s));return n*n*(3-2*n)};function Vc(s,t){return s.x0<t.x1&&s.x1>t.x0&&s.z0<t.z1&&s.z1>t.z0}function Wc(s,t){const e=Math.max(0,s.x0-t.x1,t.x0-s.x1),n=Math.max(0,s.z0-t.z1,t.z0-s.z1);return Math.hypot(e,n)}class G_{lattice=new Float32Array(4096);constructor(t){for(let e=0;e<this.lattice.length;e++)this.lattice[e]=t()}at(t,e){return this.lattice[(e%64+64)%64*64+(t%64+64)%64]}sample(t,e){const n=Math.floor(t),i=Math.floor(e),r=t-n,a=e-i,o=r*r*(3-2*r),l=a*a*(3-2*a);return ai(ai(this.at(n,i),this.at(n+1,i),o),ai(this.at(n,i+1),this.at(n+1,i+1),o),l)}}class Ki{matrices=[];colors=[];styles=[];get count(){return this.colors.length/3}add(t,e,n,i,r,a,o,l,c=1,h){const d=Math.cos(o),u=Math.sin(o);this.matrices.push(i*d,0,-i*u,0,0,r,0,0,a*u,0,a*d,0,t,e,n,1),this.colors.push(l.r*c,l.g*c,l.b*c),h&&this.styles.push(h[0],h[1],h[2],h[3])}addBox(t,e,n,i,r,a,o,l=1,c){this.add((t+i)/2,(e+r)/2,(n+a)/2,i-t,r-e,a-n,0,o,l,c)}}const H_=`
attribute vec4 aStyle;                 // x floor height (m), y window height fraction, z column width (m), w window width fraction
flat varying vec4 vCityStyle;
flat varying vec3 vCityNormal;         // axis-aligned face normal (instances are never rotated)
flat varying vec3 vCitySize;           // box size in metres
flat varying float vCitySeed;          // per-building random
varying vec3 vCityPos;                 // world position
varying vec3 vCityLocal;               // metres from the box's min corner
`,V_=`
vec3 cityScale = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
vCityLocal = ( position + 0.5 ) * cityScale;
vCitySize = cityScale;
vCityNormal = normal;
vCityStyle = aStyle;
vCityPos = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).xyz;
vCitySeed = fract( sin( dot( instanceMatrix[ 3 ].xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
`,W_=`
uniform vec3 uWindowColor;
uniform vec3 uSkyHorizon;
uniform vec3 uSkyZenith;
uniform vec3 uBelow;
uniform float uReflect;
uniform float uWindowRoughness;
uniform float uSill;
flat varying vec4 vCityStyle;
flat varying vec3 vCityNormal;
flat varying vec3 vCitySize;
flat varying float vCitySeed;
varying vec3 vCityPos;
varying vec3 vCityLocal;

// Fraction of a unit-period square wave (on for [0,duty)) covered inside a box filter of width w centred on x.
// Analytic, so distant windows fade to their average instead of shimmering.
float cityBox( float x, float duty, float w ) {
	w = max( w, 1e-3 );
	float a = x - 0.5 * w;
	float b = x + 0.5 * w;
	float fa = floor( a ) * duty + min( fract( a ), duty );
	float fb = floor( b ) * duty + min( fract( b ), duty );
	float filtered = clamp( ( fb - fa ) / w, 0.0, 1.0 );
	return mix( filtered, duty, smoothstep( 0.9, 1.6, w ) );
}

float cityHash( vec2 p ) {
	vec3 q = fract( vec3( p.xyx ) * 0.1031 );
	q += dot( q, q.yzx + 33.33 );
	return fract( ( q.x + q.y ) * q.z );
}

// Cheap stand-in for an environment lookup: pale haze at the horizon, saturated blue overhead,
// cool blue-grey "other buildings" below.
vec3 citySky( vec3 r ) {
	float up = clamp( r.y, 0.0, 1.0 );
	float down = clamp( -r.y, 0.0, 1.0 );
	vec3 sky = mix( uSkyHorizon, uSkyZenith, pow( up, 0.5 ) );
	vec3 below = mix( uSkyHorizon, uBelow, smoothstep( 0.0, 0.45, down ) );
	return r.y >= 0.0 ? sky : below;
}
`,X_=`
#include <color_fragment>

float cityTop = step( 0.5, vCityNormal.y );
float citySide = 1.0 - step( 0.5, abs( vCityNormal.y ) );
float cityAlongX = step( 0.5, abs( vCityNormal.z ) );     // +-Z faces run along X
float cityFaceLen = mix( vCitySize.z, vCitySize.x, cityAlongX );
float cityU = mix( vCityLocal.z, vCityLocal.x, cityAlongX );
// Snap the column width so a whole number of window modules fits each wall (no cut-off windows at corners).
float cityCols = max( 1.0, floor( cityFaceLen / vCityStyle.z + 0.5 ) );
float cityPx = cityU / cityFaceLen * cityCols;
float cityPy = vCityLocal.y / vCityStyle.x;
float cityWpx = fwidth( cityPx );
float cityWpy = fwidth( cityPy );
float cityWinX = cityBox( cityPx - 0.5 * ( 1.0 - vCityStyle.w ), vCityStyle.w, cityWpx );
float cityWinY = cityBox( cityPy - ( 1.0 - vCityStyle.y ) * uSill, vCityStyle.y, cityWpy );
float cityWin = cityWinX * cityWinY * citySide;

// Subtle per-window brightness variation, faded out once windows get smaller than a pixel.
float cityLod = 1.0 - smoothstep( 0.25, 0.7, max( cityWpx, cityWpy ) );
float cityVar = ( cityHash( vec2( floor( cityPx ), floor( cityPy ) ) + vCitySeed * 91.7 ) - 0.5 ) * cityLod;

vec3 cityWall = diffuseColor.rgb;
#ifdef CITY_GLASS
	vec3 cityPane = cityWall * uWindowColor * ( 1.0 + 0.7 * cityVar );
	cityWall = mix( cityWall, vec3( 0.8 ), 0.25 );         // light aluminium mullions
#else
	vec3 cityPane = uWindowColor * ( 1.0 + 0.6 * cityVar );
#endif

// Roof: slim gutter line near the edge and panel seams every 7 m.
vec2 cityRp = vCityLocal.xz;
float cityEdge = min( min( cityRp.x, vCitySize.x - cityRp.x ), min( cityRp.y, vCitySize.z - cityRp.y ) );
float cityAa = max( fwidth( cityEdge ), 0.02 );
float cityGutter = smoothstep( 0.55 - cityAa, 0.55 + cityAa, cityEdge ) * ( 1.0 - smoothstep( 0.8 - cityAa, 0.8 + cityAa, cityEdge ) );
float citySeam = 1.0 - cityBox( cityRp.x / 7.0 + 0.5, 0.975, fwidth( cityRp.x ) / 7.0 ) * cityBox( cityRp.y / 7.0 + 0.5, 0.975, fwidth( cityRp.y ) / 7.0 );
vec3 cityRoof = cityWall * ( 0.94 - 0.10 * cityGutter - 0.06 * citySeam );

diffuseColor.rgb = mix( mix( cityWall, cityPane, cityWin ), cityRoof, cityTop );

// Fake ambient occlusion: the lower parts of the canyon sit in blue shade.
float cityHeightT = smoothstep( -122.0, -50.0, vCityPos.y );
float cityAO = mix( 0.52, 1.0, cityHeightT );
diffuseColor.rgb *= cityAO * mix( vec3( 0.74, 0.84, 1.0 ), vec3( 1.0 ), cityHeightT );
`,Y_=`
#include <roughnessmap_fragment>
roughnessFactor = mix( roughnessFactor, uWindowRoughness, cityWin );
`,q_=`
vec3 cityV = normalize( vCityPos - cameraPosition );
vec3 cityR = reflect( cityV, vCityNormal );
float cityFres = mix( 0.4, 1.0, pow( 1.0 - abs( dot( vCityNormal, cityV ) ), 3.0 ) );
vec3 cityRefl = citySky( cityR );
#ifdef CITY_GLASS
	// Soft diagonal streaks, like neighbouring towers and clouds mirrored in the curtain wall.
	float cityStreak = 0.86 + 0.14 * sin( ( cityU * 0.05 + vCityPos.y * 0.035 ) * 6.2831 + vCitySeed * 40.0 );
	cityRefl *= cityStreak;
#endif
outgoingLight += cityRefl * ( uReflect * cityFres * cityWin * cityAO );
#include <opaque_fragment>
`;function Xc(s){const t=new Ke({color:16777215,roughness:s.roughness,metalness:0}),e={uWindowColor:{value:new Nt(s.windowColor)},uSkyHorizon:{value:new Nt(14479359)},uSkyZenith:{value:new Nt(4885744)},uBelow:{value:new Nt(10335442)},uReflect:{value:s.reflect},uWindowRoughness:{value:s.windowRoughness},uSill:{value:s.sill}};return t.onBeforeCompile=n=>{Object.assign(n.uniforms,e),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
${H_}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${V_}`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
${W_}`).replace("#include <color_fragment>",X_).replace("#include <roughnessmap_fragment>",Y_).replace("#include <opaque_fragment>",q_),s.glass&&(n.fragmentShader=`#define CITY_GLASS
${n.fragmentShader}`)},t.customProgramCacheKey=()=>s.glass?"rooftop-city-glass":"rooftop-city-facade",t}function K_(){const s=new fi(1,1,1);return s.deleteAttribute("uv"),s}function Yc(s,t){const e=new nn;return e.setIndex(s.getIndex()),e.setAttribute("position",s.getAttribute("position")),e.setAttribute("normal",s.getAttribute("normal")),e.setAttribute("aStyle",new Xr(new Float32Array(t),4)),e}function Z_(){const s=new ui(.5,.5,1,6,1);return s.translate(0,.5,0),s.deleteAttribute("uv"),s}function $_(){const s=[],t=new ui(1.5,1.5,3,14);t.translate(0,1.6+1.5,0),s.push(t);const e=new ui(0,1.65,.9,14);e.translate(0,1.6+3+.45,0),s.push(e);for(const[i,r]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const a=new fi(.22,1.6,.22);a.translate(i*1,.8,r*1),s.push(a)}for(const i of s)i.deleteAttribute("uv");const n=Kh(s);for(const i of s)i.dispose();return n}function Zi(s,t,e){const n=t[1][0]-t[0][0],i=t[1][1]-t[0][1],r=t[1][2]-t[0][2],a=t[2][0]-t[0][0],o=t[2][1]-t[0][1],l=t[2][2]-t[0][2],c=(i*l-r*o)*e[0]+(r*a-n*l)*e[1]+(n*o-i*a)*e[2],h=s.pos.length/3;for(const d of t)s.pos.push(d[0],d[1],d[2]),s.nor.push(e[0],e[1],e[2]);c>=0?s.idx.push(h,h+1,h+2,h,h+2,h+3):s.idx.push(h,h+2,h+1,h,h+3,h+2)}function ve(s,t,e,n,i,r,a,o,l){let c=i-t,h=r-e,d=a-n;const u=Math.hypot(c,h,d);c/=u,h/=u,d/=u;const[m,g,x]=Math.abs(h)>.9?[1,0,0]:[0,1,0];let p=h*x-d*g,f=d*m-c*x,M=c*g-h*m;const b=Math.hypot(p,f,M);p/=b,f/=b,M/=b;const E=f*d-M*h,w=M*c-p*d,A=p*h-f*c,_=(y,N,R,L,U)=>[y+p*L*o*.5+E*U*l*.5,N+f*L*o*.5+w*U*l*.5,R+M*L*o*.5+A*U*l*.5];Zi(s,[_(t,e,n,1,-1),_(i,r,a,1,-1),_(i,r,a,1,1),_(t,e,n,1,1)],[p,f,M]),Zi(s,[_(t,e,n,-1,-1),_(i,r,a,-1,-1),_(i,r,a,-1,1),_(t,e,n,-1,1)],[-p,-f,-M]),Zi(s,[_(t,e,n,-1,1),_(i,r,a,-1,1),_(i,r,a,1,1),_(t,e,n,1,1)],[E,w,A]),Zi(s,[_(t,e,n,-1,-1),_(i,r,a,-1,-1),_(i,r,a,1,-1),_(t,e,n,1,-1)],[-E,-w,-A]),Zi(s,[_(i,r,a,-1,-1),_(i,r,a,1,-1),_(i,r,a,1,1),_(i,r,a,-1,1)],[c,h,d]),Zi(s,[_(t,e,n,-1,-1),_(t,e,n,1,-1),_(t,e,n,1,1),_(t,e,n,-1,1)],[-c,-h,-d])}function J_(){const s={pos:[],nor:[],idx:[]},t=51,e=1.5,n=3;for(const[d,u]of[[-1,-1],[1,-1],[1,1],[-1,1]])ve(s,d*e,0,u*e,d*e,t,u*e,.5,.5);const i=[[-e,-e],[e,-e],[e,e],[-e,e]];for(let d=0,u=0;d<t;d+=n,u++){const m=d+n;for(let g=0;g<4;g++){const[x,p]=i[g],[f,M]=i[(g+1)%4];ve(s,x,m,p,f,m,M,.34,.34),(u+g)%2===0?ve(s,x,d,p,f,m,M,.3,.3):ve(s,f,d,M,x,m,p,.3,.3)}}const r=t;ve(s,-1.8,r+1.1,0,1.8,r+1.1,0,3.4,2.2),ve(s,2,r+1.5,-2.2,2,r+3.3,-2.2,1.8,1.8);const a=r+2.2,o=a+1.7,l=(d,u)=>{const g=3*Math.sign(u-d);ve(s,d,o,0,u,o,0,.4,.4),ve(s,d,a,.95,u,a,.95,.4,.4),ve(s,d,a,-.95,u,a,-.95,.4,.4);for(let x=d,p=0;Math.abs(x-u)>.01;x+=g,p++){const f=x+g*.5,M=x+g,b=p%2===0?.95:-.95;ve(s,x,a,b,f,o,0,.26,.26),ve(s,f,o,0,M,a,-b,.26,.26),ve(s,M,a,-.95,M,a,.95,.26,.26)}};l(0,45),l(0,-15),ve(s,-14,a-1.4,0,-11,a-1.4,0,3.4,3.4);const c=o+8.5;ve(s,-1.2,o,0,0,c,0,.42,.42),ve(s,1.2,o,0,0,c,0,.42,.42),ve(s,0,c,0,18,o,0,.18,.18),ve(s,0,c,0,36,o,0,.18,.18),ve(s,0,c,0,-13,o,0,.18,.18),ve(s,28,a-.2,0,28,a-.8,0,1.6,1.6),ve(s,28,a-.8,0,28,r-17,0,.14,.14),ve(s,28,r-17,0,28,r-18.6,0,1,1);const h=new nn;return h.setAttribute("position",new Ee(s.pos,3)),h.setAttribute("normal",new Ee(s.nor,3)),h.setIndex(s.idx),h}const tu=Ns*4;function Q_(){const t=document.createElement("canvas");t.width=1024,t.height=1024;const e=t.getContext("2d");if(!e)throw new Error("CityGenerator: 2D canvas is not available");const n=1024/tu,i=Ns*n,r=Qh*n,a=3*n;e.fillStyle="#e8edf3",e.fillRect(0,0,1024,1024);const o=[];for(let u=0;u<=4;u++)o.push(u*i);for(const u of o)e.fillStyle="#d9e0e9",e.fillRect(u-r/2,0,r,1024),e.fillRect(0,u-r/2,1024,r);for(const u of o)e.fillStyle="#a9b5c5",e.fillRect(u-r/2+a,0,r-2*a,1024),e.fillRect(0,u-r/2+a,1024,r-2*a);e.fillStyle="#f2f5f9";const l=3*n;for(const u of o)for(let m=0;m<1024;m+=2*l)o.some(g=>m+l>g-r/2&&m<g+r/2)||(e.fillRect(u-.18*n,m,.36*n,l),e.fillRect(m,u-.18*n,l,.36*n));const c=.7*n,h=3*n;for(const u of o)for(const m of o)for(let g=-r/2+a+c*.6;g<r/2-a-c*.6;g+=c*2)for(const x of[-1,1]){const p=x*(r/2+h*.05)-(x>0?0:h);e.fillRect(u+g,m+p,c,h),e.fillRect(u+p,m+g,h,c)}const d=new Th(t);return d.colorSpace=Xe,d.wrapS=Ri,d.wrapT=Ri,d.anisotropy=8,d}class j_{white=new Ki;glass=new Ki;flat=new Ki;tanks=new Ki;masts=new Ki;cranes=new Ki;rng;noise;zones;routeRects;corridors=[];corridorTop;center;constructor(t){this.rng=k_(t.seed??1337),this.noise=new G_(this.rng),this.zones=t.exclude.map(({rect:d,topY:u})=>({rect:d,topY:u,blocked:{x0:d.x0-Ar,z0:d.z0-Ar,x1:d.x1+Ar,z1:d.z1+Ar}}));let e=1/0,n=1/0,i=-1/0,r=-1/0;for(const{rect:d}of this.zones)e=Math.min(e,d.x0),n=Math.min(n,d.z0),i=Math.max(i,d.x1),r=Math.max(r,d.z1);const a=this.zones.length>0;this.center=t.center??(a?{x:(e+i)/2,z:(n+r)/2}:{x:0,z:0}),this.center={x:Math.round(this.center.x),z:Math.round(this.center.z)},this.routeRects=a?this.zones.map(d=>d.rect):[{x0:this.center.x,z0:this.center.z,x1:this.center.x,z1:this.center.z}];const o=this.center,l=this.rng()<.5?-1:1,c=o.x+l*(170+this.rng()*80),h=o.z-l*(300+this.rng()*120);this.corridors.push({x0:o.x-50,x1:o.x+50,z0:o.z-950,z1:o.z+800},{x0:c-38,x1:c+38,z0:o.z-800,z1:o.z+700},{x0:o.x-850,x1:o.x+700,z0:h-44,z1:h+44}),this.corridorTop=li+26+this.rng()*30,this.layout(a?{minX:e,minZ:n,maxX:i,maxZ:r}:{minX:o.x,minZ:o.z,maxX:o.x,maxZ:o.z})}data(){return{white:this.white,glass:this.glass,flat:this.flat,tanks:this.tanks,masts:this.masts,cranes:this.cranes,center:this.center}}layout(t){const e=Ns*4,n=this.center.x,i=this.center.z,r=Math.floor((t.minX-ri-n)/e),a=Math.ceil((t.maxX+ri-n)/e),o=Math.floor((t.minZ-ri-i)/e),l=Math.ceil((t.maxZ+ri-i)/e);for(let c=o;c<l;c++)for(let h=r;h<a;h++)this.visit(n+h*e,i+c*e,e)}routeGap(t){let e=1/0;for(const n of this.routeRects)e=Math.min(e,Wc(t,n));return e}visit(t,e,n){const i={x0:t,z0:e,x1:t+n,z1:e+n},r=this.routeGap(i);if(!(r>ri)){if(n>Ns&&r<I_[n]){const a=n/2;this.visit(t,e,a),this.visit(t+a,e,a),this.visit(t,e+a,a),this.visit(t+a,e+a,a);return}this.buildBlock(i,n>128?2:n>Ns?1:0,r)}}buildBlock(t,e,n){const i=this.rng;if(n>70&&e<2&&i()<(e===0?.04:.03))return;const r=Qh/2,a={x0:t.x0+r,z0:t.z0+r,x1:t.x1-r,z1:t.z1-r},o=[];this.subdivide(a,B_[e],o,0);for(const l of o)this.addBuilding({x0:l.x0+Tr,z0:l.z0+Tr,x1:l.x1-Tr,z1:l.z1-Tr},e)}subdivide(t,e,n,i){const r=t.x1-t.x0,a=t.z1-t.z0,o=r>=a,l=o?r:a,c=l>e.maxSide,h=l>=e.minSide*2&&this.rng()<e.splitChance*Math.pow(.6,i);if(!c&&!h){n.push(t);return}const d=.36+this.rng()*.28;if(o){const u=t.x0+r*d;this.subdivide({x0:t.x0,z0:t.z0,x1:u,z1:t.z1},e,n,i+1),this.subdivide({x0:u,z0:t.z0,x1:t.x1,z1:t.z1},e,n,i+1)}else{const u=t.z0+a*d;this.subdivide({x0:t.x0,z0:t.z0,x1:t.x1,z1:u},e,n,i+1),this.subdivide({x0:t.x0,z0:u,x1:t.x1,z1:t.z1},e,n,i+1)}}clip(t){let e=t;for(let n=0;n<8;n++){const i=this.zones.find(c=>Vc(e,c.blocked));if(!i)return e;const r=i.blocked,a=[{x0:e.x0,z0:e.z0,x1:Math.min(e.x1,r.x0),z1:e.z1},{x0:Math.max(e.x0,r.x1),z0:e.z0,x1:e.x1,z1:e.z1},{x0:e.x0,z0:e.z0,x1:e.x1,z1:Math.min(e.z1,r.z0)},{x0:e.x0,z0:Math.max(e.z0,r.z1),x1:e.x1,z1:e.z1}];let o=null,l=0;for(const c of a){const h=c.x1-c.x0,d=c.z1-c.z0;Math.min(h,d)<Oc||h*d>l&&(l=h*d,o=c)}if(!o)return null;e=o}return null}heightCap(t){let e=1/0;for(const n of this.zones){const i=Wc(t,n.rect);e=Math.min(e,n.topY-U_+Math.max(0,i-N_)*F_)}return e}pickWhiteStyle(){const t=this.rng,e=3.6+Math.floor(t()*3)*.3,n=t();return n<.45?[e,.5+t()*.12,8+t()*6,.9+t()*.06]:n<.8?[e,.5+t()*.1,2.8+t()*.8,.5+t()*.12]:[e,.94,2.4+t()*.8,.45+t()*.12]}pickGlassStyle(){const t=this.rng,e=t()<.45;return[3.8+t()*.4,e?.68+t()*.06:.86+t()*.05,1.6+t()*1.4,.93+t()*.04]}addBuilding(t,e){const n=this.rng,i=this.clip(t);if(!i)return;const r=i.x1-i.x0,a=i.z1-i.z0;if(Math.min(r,a)<Oc)return;const o=(i.x0+i.x1)/2,l=(i.z0+i.z1)/2,c=this.routeGap(i);let h=this.heightCap(i);const d=this.corridors.some(L=>Vc(i,L));d&&(h=Math.min(h,this.corridorTop));const u=Hc(30,900,c),m=jh(.62*this.noise.sample(o/420,l/420)+.38*this.noise.sample(o/170+17,l/170+31)),g=(.02+.2*u)*(.4+1.5*m),x=!d&&Math.min(r,a)>=26&&n()<g;let p;if(x)p=ai(130,ai(190,340,u),Math.pow(n(),1.2));else{const L=ai(18,36,u),U=ai(95,175,u)+(m-.5)*40;p=L+(U-L)*Math.pow(n(),ai(1.2,1.7,u))}const f=n()<.16+.52*Hc(40,170,p),M=f?this.pickGlassStyle():this.pickWhiteStyle(),b=M[0],E=Math.min(h-1.2,Io),w=Math.min(Math.floor((li+p-yi)/b),Math.floor((E-yi)/b));if(w<3)return;const A=f?this.glass:this.white,_=f?zc[Math.floor(n()*zc.length)]:Bc[Math.floor(n()*Bc.length)],y=f?.85+n()*.3:.93+n()*.07;let N=yi,R=i;if(w>=28&&Math.min(r,a)>=34&&n()<.5){let L=w,U=yi,G=i;const D=n()<.45?3:2;for(let H=0;H<D;H++){const Y=H===D-1,F=Y?L:Math.max(4,Math.round(L*(.5+n()*.2))),tt=U+F*b;if(A.addBox(G.x0,U,G.z0,G.x1,tt,G.z1,_,y,M),L-=F,U=tt,R=G,Y)break;const V=G.x1-G.x0,j=G.z1-G.z0,et=V*(.6+n()*.25),Tt=j*(.6+n()*.25),Ot=G.x0+(V-et)*(.2+n()*.6),q=G.z0+(j-Tt)*(.2+n()*.6);G={x0:Ot,z0:q,x1:Ot+et,z1:q+Tt}}N=U}else N=yi+w*b,A.addBox(i.x0,yi,i.z0,i.x1,N,i.z1,_,y,M);this.decorate(R,N,h-N-1.2,{level:e,gap:c,floors:w,floorH:b,glass:f,tower:x,w:r,d:a})}decorate(t,e,n,i){const r=this.rng,{level:a,gap:o,floors:l,floorH:c,glass:h,tower:d}=i,u=t.x1-t.x0,m=t.z1-t.z0,g=this.flat;if(a<2&&!h&&r()<.6&&g.addBox(t.x0-.5,e-.15,t.z0-.5,t.x1+.5,e+.85,t.z1+.5,kc,.97+r()*.03),a<2&&!h&&l>=4&&r()<.12){const f=r()<.65?Ts[Math.floor(r()*Ts.length)]:Rr[Math.floor(r()*Rr.length)],M=c*(.5+r()*.5),b=yi+Math.floor(l*(.45+r()*.4))*c;g.addBox(t.x0-.35,b,t.z0-.35,t.x1+.35,b+M,t.z1+.35,f,1)}const x=d?14+r()*34:6+r()*16;if(r()<(d?.55:.18)&&n>=x){const f=d?.5+r()*.5:.25+r()*.25;this.masts.add(t.x0+u*(.25+r()*.5),e,t.z0+m*(.25+r()*.5),f,x,f,0,r()<.2?Ts[0]:ei[Math.floor(r()*ei.length)])}if(o>650||u<8||m<8)return;if(u>=14&&m>=14&&n>=4.5&&r()<.45){const f=5+r()*4,M=5+r()*4,b=2.8+r()*1.4,E=t.x0+2+r()*Math.max(0,u-f-4),w=t.z0+2+r()*Math.max(0,m-M-4),A=r()<.12,_=A?r()<.6?Ts[0]:Rr[0]:kc;g.addBox(E,e,w,E+f,e+b,w+M,_,A?1:.95)}const p=Math.min(6,Math.floor(r()*(1+u*m/450)));for(let f=0;f<p;f++){const M=1.8+r()*1.8,b=1.2+r()*1.2,E=1.1+r()*.9;if(n<E||u<M+4||m<b+4)continue;const w=t.x0+1.5+r()*(u-M-3),A=t.z0+1.5+r()*(m-b-3);g.addBox(w,e,A,w+M,e+E,A+b,ei[Math.floor(r()*ei.length)],.92+r()*.08)}if(!h&&n>=6&&u>=10&&m>=10&&r()<.16){const f=.8+r()*.6;this.tanks.add(t.x0+3+r()*(u-6),e,t.z0+3+r()*(m-6),f,f,f,r()*Math.PI,ei[Math.floor(r()*ei.length)])}if(a<2&&!h&&u>=16&&n>=6&&r()<.05){const f=8+r()*5,M=3+r()*1.6,b=r(),E=b<.5?Rr[0]:b<.8?z_:Ts[0],w=t.x0+f/2+1+r()*(u-f-2);g.addBox(w-f/2,e+1.2,t.z1-1.8,w+f/2,e+1.2+M,t.z1-1.3,E,1),g.addBox(w-f/2+.6,e,t.z1-1.7,w-f/2+.9,e+1.2,t.z1-1.4,ei[1]),g.addBox(w+f/2-.9,e,t.z1-1.7,w+f/2-.6,e+1.2,t.z1-1.4,ei[1])}if(this.cranes.count<O_&&o>110&&o<800&&e-li>50&&Math.min(u,m)>=20&&r()<.02){const f=.9+r()*.5;this.cranes.add(t.x0+u*(.35+r()*.3),e,t.z0+m*(.35+r()*.3),f,f,f,r()*Math.PI*2,Gc[Math.floor(r()*Gc.length)])}}}function $i(s,t,e,n,i){if(e.count===0)return null;const r=new bh(s,t,e.count);return r.name=i,r.instanceMatrix.array.set(e.matrices),r.instanceMatrix.setUsage(Ao),r.instanceMatrix.needsUpdate=!0,r.instanceColor=new Xr(new Float32Array(e.colors),3),r.instanceColor.setUsage(Ao),r.boundingSphere=n.clone(),r.castShadow=!1,r.receiveShadow=!1,r.matrixAutoUpdate=!1,r}function tx(s,t){const n=new j_(t).data(),{center:i}=n,r=new ls(new O(i.x,(li+Io)/2,i.z),0);{let _=ri;for(const{rect:y}of t.exclude)_=Math.max(_,ri+Math.hypot(y.x0-i.x,y.z0-i.z),ri+Math.hypot(y.x1-i.x,y.z1-i.z));r.radius=Math.hypot(_*1.42,(Io-li)/2)}const a=new je;a.name="city",a.matrixAutoUpdate=!1;const o=[],l=_=>(o.push(_),_),c=_=>{_&&a.add(_)},h=l(K_()),d=l(Xc({glass:!1,roughness:.88,windowRoughness:.35,reflect:.3,windowColor:3495290,sill:.55})),u=l(Xc({glass:!0,roughness:.55,windowRoughness:.14,reflect:.62,windowColor:7311284,sill:.5})),m=l(new ba({color:16777215})),g=l(new ba({color:16777215}));c($i(l(Yc(h,n.white.styles)),d,n.white,r,"city-midrise")),c($i(l(Yc(h,n.glass.styles)),u,n.glass,r,"city-glass")),c($i(h,m,n.flat,r,"city-clutter")),c($i(l($_()),m,n.tanks,r,"city-tanks")),c($i(l(Z_()),m,n.masts,r,"city-masts")),c($i(l(J_()),g,n.cranes,r,"city-cranes"));const x=5600,p=l(Q_()),f=x/tu;p.repeat.set(f,f);const M=(-.5*f%.25+.25)%.25;p.offset.set(M,M);const b=l(new hs(x,x,1,1));b.rotateX(-Math.PI/2);const E=l(new ba({map:p,color:12109530})),w=new Fe(b,E);w.name="city-ground",w.position.set(i.x,li,i.z),w.castShadow=!1,w.receiveShadow=!1,w.renderOrder=1,w.matrixAutoUpdate=!1,w.updateMatrix(),a.add(w),a.updateMatrix(),s.add(a);let A=!1;return{dispose(){if(!A){A=!0,s.remove(a);for(const _ of a.children)_ instanceof bh&&_.dispose();a.clear();for(const _ of o)_.dispose()}}}}const ex=new O(.45,.72,-.62).normalize(),fn={zenith:3112928,horizon:13953535,ground:11849194,sun:16773596,cloudLit:16777215,cloudShade:10336476,hemiSky:13624319,hemiGround:14078927},qc={toneMapping:Fo,exposure:1},nx=8e-4,ix=1e3,Je={intensity:4.2,distance:220,mapSize:2048,extent:55,bias:-4e-4,normalBias:.05,radius:2.2},sx=1,rx=.85,ax=`
  varying vec3 vDir;
  void main() {
    vDir = position; // the dome is centred on the camera, so local == world direction
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,ox=`
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShade;
  uniform float uTime;
  varying vec3 vDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  // Four octaves of value noise: soft puffy masses with a little fine detail.
  float fbm4(vec2 p) {
    float a = 0.5;
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      s += a * vnoise(p);
      p = p * 2.03 + vec2(11.7, 5.3);
      a *= 0.5;
    }
    return s / 0.9375;
  }

  // Cheaper two-octave version used for the self-shadowing probe.
  float fbm2(vec2 p) {
    return (0.5 * vnoise(p) + 0.25 * vnoise(p * 2.03 + vec2(11.7, 5.3))) / 0.75;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;

    // Vertical gradient: pale haze at the horizon rising to a vivid blue zenith.
    // Blended in a square-root (gamma-like) space: a linear mix of a dark blue and a pale haze
    // washes the whole mid sky out, this keeps it saturated much closer to the zenith.
    float up = clamp(h, 0.0, 1.0);
    vec3 gradient = mix(sqrt(uHorizon), sqrt(uZenith), pow(up, 0.62));
    vec3 col = gradient * gradient;
    // Below the horizon continue the haze, deepening slowly (seen through gaps in the city).
    col = mix(col, uGround, smoothstep(-0.05, -0.7, h));

    float sd = max(dot(dir, uSunDir), 0.0);

    // Cumulus: project the view ray on a plane above the viewer so the clouds converge towards the
    // horizon, concentrated in a low band like the references.
    if (h > 0.0 && h < 0.8) {
      vec2 p = dir.xz / (h + 0.3);
      p = p * 1.35 + vec2(uTime * 0.010, uTime * 0.004);
      float d = fbm4(p);
      // Coverage thins out with height so the upper sky stays clear blue.
      float thr = mix(0.50, 0.72, smoothstep(0.04, 0.6, h));
      float c = smoothstep(thr, thr + 0.2, d);
      if (c > 0.0) {
        // Self-shadowing: density a little way towards the sun; thicker there means this
        // point is on the shaded side.
        vec2 toSun = normalize(uSunDir.xz + 1e-4) * 0.16;
        float dl = fbm2(p + toSun);
        float lit = clamp(0.62 + (d - dl) * 4.5, 0.0, 1.0);
        float core = smoothstep(thr + 0.08, thr + 0.5, d);
        vec3 cloud = mix(uCloudShade, uCloudLit, lit * (1.0 - 0.35 * core));
        cloud += uSunColor * pow(sd, 6.0) * 0.35 * (1.0 - core); // silver lining towards the sun
        // Fade into the haze right at the horizon where the projection is very dense.
        c *= smoothstep(0.0, 0.07, h);
        col = mix(col, cloud, c * 0.96);
      }
    }

    // Sun: wide warm glow, tight corona and a stylised disc (HDR so it also glints in reflections).
    col += uSunColor * (0.16 * pow(sd, 5.0) + 0.45 * pow(sd, 90.0));
    col += uSunColor * smoothstep(0.99955, 0.9999, sd) * 8.0;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // Cheap blue-noise-ish dither against gradient banding (a few 1/255 levels, invisible otherwise).
    gl_FragColor.rgb += (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
  }
`;function Kc(s,t){const e={uZenith:{value:new Nt(fn.zenith)},uHorizon:{value:new Nt(fn.horizon)},uGround:{value:new Nt(fn.ground)},uSunDir:{value:s},uSunColor:{value:new Nt(fn.sun)},uCloudLit:{value:new Nt(fn.cloudLit)},uCloudShade:{value:new Nt(fn.cloudShade)},uTime:{value:t}};return new di({name:"rf-sky",uniforms:e,vertexShader:ax,fragmentShader:ox,side:qe,depthWrite:!1,depthTest:!1,fog:!1,toneMapped:!1})}const Zc=new O,lx=new O,cx=new O,ka=new O,hx=new O(0,1,0);function ux(s,t){s.outputColorSpace=Xe,s.toneMapping=qc.toneMapping,s.toneMappingExposure=qc.exposure,s.shadowMap.enabled=!0,s.shadowMap.type=Ps,s.setClearColor(fn.horizon,1);const e=ex.clone(),n=new ks(ix,32,20),i=Kc(e,0),r=new Fe(n,i);r.name="rf-sky",r.frustumCulled=!1,r.renderOrder=-1e3,t.add(r);const a=i.uniforms.uTime,o=new Yo(fn.horizon,nx);t.fog=o;const l=new qo,c=new ks(10,24,16),h=Kc(e,37),d=new Fe(c,h);d.frustumCulled=!1,l.add(d);const u=new Gs(s),m=u.fromScene(l,0,.1,100,{size:256});u.dispose(),c.dispose(),h.dispose(),t.environment=m.texture,t.environmentIntensity=rx;const g=new Lh(fn.hemiSky,fn.hemiGround,sx);g.name="rf-hemisphere",t.add(g);const x=new Nh(fn.sun,Je.intensity);x.name="rf-sun",x.castShadow=!0,x.shadow.mapSize.set(Je.mapSize,Je.mapSize),x.shadow.camera.left=-55,x.shadow.camera.right=Je.extent,x.shadow.camera.top=Je.extent,x.shadow.camera.bottom=-55,x.shadow.camera.near=1,x.shadow.camera.far=Je.distance*2,x.shadow.camera.updateProjectionMatrix(),x.shadow.bias=Je.bias,x.shadow.normalBias=Je.normalBias,x.shadow.radius=Je.radius,x.position.copy(e).multiplyScalar(Je.distance),t.add(x),t.add(x.target);const p=lx.crossVectors(hx,e).normalize().clone(),f=cx.crossVectors(e,p).normalize().clone(),M=2*Je.extent/Je.mapSize;let b=0,E=!1;return{sun:x,sunDirection:e,update(w,A,_){b+=w,a.value=b,_.getWorldPosition(Zc),r.position.copy(Zc);const y=Math.round(A.dot(p)/M)*M,N=Math.round(A.dot(f)/M)*M,R=A.dot(e);ka.set(0,0,0).addScaledVector(p,y).addScaledVector(f,N).addScaledVector(e,R),x.target.position.copy(ka),x.position.copy(ka).addScaledVector(e,Je.distance),x.target.updateMatrixWorld(),x.updateMatrixWorld()},dispose(){E||(E=!0,t.remove(r,g,x,x.target),n.dispose(),i.dispose(),x.shadow.dispose(),g.dispose(),m.dispose(),t.environment===m.texture&&(t.environment=null),t.fog===o&&(t.fog=null))}}}const Ei=1/qh;class dx{buckets=new Map;triangleCount=0;bucket(t){let e=this.buckets.get(t);return e||(e={pos:[],nrm:[],uv:[],idx:[]},this.buckets.set(t,e)),e}quad(t,e,n,i,r,a,o){const l=this.bucket(t),c=l.pos.length/3;for(const h of[n,i,r,a])l.pos.push(h[0],h[1],h[2]),l.nrm.push(e[0],e[1],e[2]),o==="zy"?l.uv.push(h[2]*Ei,h[1]*Ei):o==="xy"?l.uv.push(h[0]*Ei,h[1]*Ei):l.uv.push(h[0]*Ei,h[2]*Ei);l.idx.push(c,c+1,c+2,c,c+2,c+3),this.triangleCount+=2}addBox(t,e,n,i,r,a,o){const l=typeof o=="string"?{top:o,bottom:o,side:o}:o,c=l.px??l.side,h=l.nx??l.side,d=l.pz??l.side,u=l.nz??l.side;c&&this.quad(c,[1,0,0],[i,e,a],[i,e,n],[i,r,n],[i,r,a],"zy"),h&&this.quad(h,[-1,0,0],[t,e,n],[t,e,a],[t,r,a],[t,r,n],"zy"),d&&this.quad(d,[0,0,1],[t,e,a],[i,e,a],[i,r,a],[t,r,a],"xy"),u&&this.quad(u,[0,0,-1],[i,e,n],[t,e,n],[t,r,n],[i,r,n],"xy"),l.top&&this.quad(l.top,[0,1,0],[t,r,a],[i,r,a],[i,r,n],[t,r,n],"xz"),l.bottom&&this.quad(l.bottom,[0,-1,0],[t,e,n],[i,e,n],[i,e,a],[t,e,a],"xz")}addCylinder(t,e,n,i,r,a,o,l=12){const c=this.bucket(o),h=a/2,d=(p,f,M)=>t==="y"?[e+p,n+f,i+M]:t==="x"?[e+f,n+p,i+M]:[e+p,n+M,i+f],u=(p,f,M)=>t==="y"?[p,f,M]:t==="x"?[f,p,M]:[p,M,f],m=c.pos.length/3;for(let p=0;p<=l;p++){const f=p/l*Math.PI*2,M=Math.cos(f),b=Math.sin(f);for(const E of[-h,h]){const w=d(M*r,E,b*r),A=u(M,0,b);c.pos.push(w[0],w[1],w[2]),c.nrm.push(A[0],A[1],A[2]),c.uv.push(p/l,(E+h)*Ei)}}const g=t!=="y",x=(p,f,M)=>g?c.idx.push(p,M,f):c.idx.push(p,f,M);for(let p=0;p<l;p++){const f=m+p*2;x(f,f+1,f+2),x(f+1,f+3,f+2),this.triangleCount+=2}for(const p of[-1,1]){const f=c.pos.length/3,M=d(0,p*h,0),b=u(0,p,0);c.pos.push(M[0],M[1],M[2]),c.nrm.push(b[0],b[1],b[2]),c.uv.push(.5,.5);for(let E=0;E<=l;E++){const w=E/l*Math.PI*2,A=d(Math.cos(w)*r,p*h,Math.sin(w)*r);c.pos.push(A[0],A[1],A[2]),c.nrm.push(b[0],b[1],b[2]),c.uv.push(.5+Math.cos(w)*.5,.5+Math.sin(w)*.5)}for(let E=0;E<l;E++)p>0?x(f,f+2+E,f+1+E):x(f,f+1+E,f+2+E),this.triangleCount+=1}}build(t){const e=new je;e.name="level-geometry";for(const[n,i]of this.buckets){const r=new nn;r.setAttribute("position",new Ee(i.pos,3)),r.setAttribute("normal",new Ee(i.nrm,3)),r.setAttribute("uv",new Ee(i.uv,2));const a=i.pos.length/3;r.setIndex(a>65535?new Zo(i.idx,1):new Ko(i.idx,1)),r.computeBoundingSphere(),r.computeBoundingBox();const o=new Fe(r,t.get(n));o.name=`level-${n}`,o.castShadow=!0,o.receiveShadow=!0,o.matrixAutoUpdate=!1,o.updateMatrix(),e.add(o)}return e}clear(){this.buckets.clear(),this.triangleCount=0}}const fx=130,px=.95,Ji=.4,As=Math.PI;function mx(s){const t=new dx,e=new M_,n=[],i=[],r=[],a=(nt,ot,xt,vt,at,bt,kt,P={})=>{t.addBox(nt,ot,xt,vt,at,bt,kt),e.add({minX:nt,minY:ot,minZ:xt,maxX:vt,maxY:at,maxZ:bt},P)},o=(nt,ot,xt,vt,at,bt,kt)=>t.addBox(nt,ot,xt,vt,at,bt,kt),l=(nt,ot,xt)=>{let vt=[[nt,ot]];for(const[at,bt]of xt??[]){const kt=[];for(const[P,Xt]of vt)bt<=P||at>=Xt?kt.push([P,Xt]):(at>P&&kt.push([P,at]),bt<Xt&&kt.push([bt,Xt]));vt=kt}return vt.filter(([at,bt])=>bt-at>.05)},c=(nt,ot,xt,vt,at,bt={})=>{n.push({rect:{x0:nt,z0:xt,x1:ot,z1:vt},topY:at}),a(nt,at-fx,xt,ot,at,vt,{top:"roof",side:bt.body??"facade"});const kt=bt.parapets??"",P=kt.includes("w"),Xt=kt.includes("e"),Gt=(re,wt,zt,T)=>a(re,at,wt,zt,at+px,T,{top:"trim",side:"white"});if(P)for(const[re,wt]of l(xt,vt,bt.cuts?.w))Gt(nt,re,nt+Ji,wt);if(Xt)for(const[re,wt]of l(xt,vt,bt.cuts?.e))Gt(ot-Ji,re,ot,wt);const Ht=nt+(P?Ji:0),it=ot-(Xt?Ji:0);if(kt.includes("n"))for(const[re,wt]of l(Ht,it,bt.cuts?.n))Gt(re,xt,wt,xt+Ji);if(kt.includes("s"))for(const[re,wt]of l(Ht,it,bt.cuts?.s))Gt(re,vt-Ji,wt,vt)},h=(nt,ot,xt,vt,at,bt)=>{n.push({rect:{x0:nt,z0:xt,x1:ot,z1:vt},topY:at}),a(nt,at-190,xt,ot,at,vt,{top:"roof",side:bt})},d=(nt,ot,xt,vt,at,bt="red")=>o(nt,at,ot,xt,at+.025,vt,{top:bt}),u=(nt,ot,xt,vt,at,bt,kt={})=>{const P=nt-vt/2,Xt=nt+vt/2,Gt=ot-at/2,Ht=ot+at/2;a(P,xt,Gt,Xt,xt+bt,Ht,{top:"trim",side:kt.red?"red":"white"}),t.addCylinder("y",nt,xt+bt+.02,ot,Math.min(vt,at)*.34,.04,"darkGray",16);const it=.04;switch(kt.face??"e"){case"e":o(Xt,xt+.15,Gt+.15,Xt+it,xt+bt-.15,Ht-.15,{px:"darkGray"});break;case"w":o(P-it,xt+.15,Gt+.15,P,xt+bt-.15,Ht-.15,{nx:"darkGray"});break;case"s":o(P+.15,xt+.15,Ht,Xt-.15,xt+bt-.15,Ht+it,{pz:"darkGray"});break;default:o(P+.15,xt+.15,Gt-it,Xt-.15,xt+bt-.15,Gt,{nz:"darkGray"});break}},m=(nt,ot,xt,vt,at,bt,kt)=>{a(nt,at,ot,xt,at+bt,vt,{top:"roof",side:"white"}),o(nt-.06,at+bt-.12,ot-.06,xt+.06,at+bt,vt+.06,{top:"trim",side:"trim"});const P=1.15,Xt=2.15;{const Gt=(ot+vt)/2,Ht=xt,it=1,re={px:"black"},wt={px:"red"};o(Math.min(Ht,Ht+it*.04),at,Gt-P/2-.1,Math.max(Ht,Ht+it*.04),at+Xt+.1,Gt+P/2+.1,re),o(Math.min(Ht,Ht+it*.08),at,Gt-P/2,Math.max(Ht,Ht+it*.08),at+Xt,Gt+P/2,wt)}},g=(nt,ot,xt,vt,at,bt,kt,P="red")=>{const Xt=(at+bt)/2,Gt=Math.abs(bt-at);nt==="z"?t.addCylinder("z",ot,xt,Xt,kt,Gt,P,10):t.addCylinder("x",Xt,xt,vt,kt,Gt,P,10)},x=(nt,ot,xt,vt,at)=>{const P=Math.max(1,Math.round(Math.abs(vt-xt)/2));for(let Xt=0;Xt<=P;Xt++){const Gt=xt+(vt-xt)*Xt/P;o(ot-.05,at,Gt-.05,ot+.05,at+1.05,Gt+.05,"trim")}for(const Xt of[at+.55,at+1.05-.03])o(ot-.035,Xt,xt,ot+.035,Xt+.06,vt,"trim");e.add({minX:ot-.05,maxX:ot+.05,minY:at,maxY:at+1.05,minZ:Math.min(xt,vt),maxZ:Math.max(xt,vt)})},p=(nt,ot,xt,vt,at,bt)=>{a(nt,at,xt,ot,at+bt,vt,{top:"red",side:"white"}),o(nt,at+bt-.2,xt-.015,ot,at+bt-.08,xt,{nz:"red"}),o(nt,at+bt-.2,vt,ot,at+bt-.08,vt+.015,{pz:"red"})},f=(nt,ot,xt,vt,at,bt,kt=1)=>{a(nt,at+kt,xt,ot,at+bt,vt,{top:"white",side:"red",bottom:"darkGray"}),a(nt,at,xt,nt+.35,at+kt,xt+.35,"darkGray"),a(nt,at,vt-.35,nt+.35,at+kt,vt,"darkGray"),a(ot-.35,at,xt,ot,at+kt,xt+.35,"darkGray"),a(ot-.35,at,vt-.35,ot,at+kt,vt,"darkGray")},M=(nt,ot,xt,vt,at,bt,kt=1)=>{a(nt,at+kt,xt,ot,at+bt,vt,{top:"white",side:"red",bottom:"darkGray"});for(const[P,Xt]of[[nt,xt],[nt,vt-.35],[ot-.35,xt],[ot-.35,vt-.35]])a(P,at,Xt,P+.35,at+kt,Xt+.35,"darkGray")},b=0;c(-12,12,-70,8,b,{parapets:"s"}),x("z",-11.85,-70,-15.4,b),x("z",-11.85,-6.6,8,b),x("z",11.85,-70,8,b),m(-12,-15,-7,-7,b,3.6),u(10.4,-14,b,1.9,1.3,1.05,{face:"w"}),u(10.4,-23,b,1.9,1.3,1.05,{face:"w"}),u(-10.4,-30,b,1.9,1.3,1.05,{face:"e"}),u(10.4,-45,b,1.9,1.3,1.05,{face:"w",red:!0}),u(-10.4,-58,b,1.9,1.3,1.05,{face:"e"}),g("z",-11.3,b+.22,0,-68,-16,.11),o(3.2,b,-9,5.4,b+.05,-6.8,{top:"grate"}),o(-1.2,b,-4.6,1.2,b+.02,-4.2,{top:"white"}),p(-11.6,11.6,-36.6,-36,b,1.1),f(-11.6,11.6,-52.7,-51.3,b,2),d(-11.6,-70,11.6,-68.6,b),d(-.1,-68.6,.1,-61,b,"red");const E=-1;c(-12,12,-100,-73.2,E,{parapets:"ew"}),u(-10.4,-80,E,1.9,1.3,1.05,{face:"e"}),u(10.4,-92,E,1.9,1.3,1.05,{face:"w",red:!0}),d(-11.6,-100,11.6,-98.6,E);const w=-1.6;c(-9,9,-128,-104.4,w,{parapets:"ew"}),p(-3.4,3.4,-117.3,-116.7,w,1.1),g("z",-8.3,w+.22,0,-126,-106,.11),d(-8.6,-128,8.6,-126.6,w);const A=-1.6;c(-6,14,-156,-133.2,A,{parapets:"wn"}),u(-4.6,-140,A,1.9,1.3,1.05,{face:"e"}),u(2,-153.6,A,1.9,1.3,1.05,{face:"s",red:!0}),d(12.6,-156,14,-133.2,A);const _=-1.1;c(18.6,42,-163,-139,_,{parapets:"ns"}),u(24,-161.4,_,1.9,1.3,1.05,{face:"s"}),u(30,-140.6,_,1.9,1.3,1.05,{face:"n"}),d(40.6,-162.6,42,-139.4,_);const y=-2.1;c(47.4,120,-163,-139,y,{parapets:"ns"}),M(60,61.4,-162.6,-139.4,y,2.2),M(72,79,-162.6,-139.4,y,2.8),p(88,89,-162.6,-139.4,y,1.2),M(98,99.4,-162.6,-139.4,y,2.1),M(108,109.4,-162.6,-139.4,y,2.3),u(53,-161.2,y,1.9,1.3,1,{face:"s"}),u(66,-140.8,y,1.9,1.3,1,{face:"n",red:!0}),u(84,-161.2,y,1.9,1.3,1,{face:"s"}),u(93,-140.8,y,1.9,1.3,1,{face:"n"}),u(103.5,-161.2,y,1.9,1.3,1,{face:"s",red:!0}),g("x",0,y+.22,-162.2,48,118,.11),d(118.6,-162.6,120,-139.4,y),d(50,-151.1,58,-150.9,y),c(124.8,148,-163,-139,y,{parapets:"s"}),d(128,-162.45,148,-162.05,y),d(146.2,-163,148,-139.4,y);const N=-4.4;c(159.5,195,-163,-139,N,{parapets:"s"}),h(124.8,196,-215,-163,14,"facade"),a(143,-6.5,-163,162,4.5,-162.7,{nz:"red",px:"red",nx:"red",pz:"red",top:"red"},{wallRun:!0}),o(143,4.5,-163,162,4.75,-162.6,{top:"white",pz:"white",nz:"white"});for(let nt=144.5;nt<161;nt+=2.6)o(nt,-2.35,-162.69,nt+1.4,-2.05,-162.66,{pz:"white"});u(170,-161.4,N,1.9,1.3,1.05,{face:"s"}),u(186,-140.6,N,1.9,1.3,1.05,{face:"n",red:!0}),g("x",0,N+.22,-140.3,162,192,.11),d(193.6,-162.6,195,-139.4,N);const R=-4.4;c(200,224,-163,-120,R,{parapets:"wen",cuts:{w:[[-163,-143]]}}),p(200.4,223.6,-141,-140.4,R,1.15),u(221.4,-150,R,1.9,1.3,1.05,{face:"w",red:!0}),u(202.6,-131,R,1.9,1.3,1.05,{face:"e"}),d(200.4,-121.4,223.6,-120,R),d(210.9,-135,211.1,-121.4,R),c(200,224,-114.8,-78,R,{parapets:"we",cuts:{w:[[-98,-78]]}}),a(200,R,-104,224,R+2.3,-99,{top:"roof",side:"white"}),o(200.4,R+2.18,-104.02,223.6,R+2.32,-103.6,{top:"red",nz:"red"}),o(200.4,R+1,-104.02,223.6,R+1.12,-104,{nz:"red"}),u(221.2,-110,R,1.9,1.3,1.05,{face:"w"}),d(200.4,-94,223.6,-92.6,R,"trim"),h(165,200,-98,-55,10,"glass"),a(200,-10,-84,200.3,0,-66,{px:"red",pz:"red",nz:"red",top:"red"},{wallRun:!0}),o(200,0,-84,200.4,.25,-66,{top:"white",px:"white"});for(let nt=-83;nt<-66.5;nt+=2.6)o(200.3,-5.2,nt,200.34,-4.9,nt+1.4,{px:"white"});d(200.6,-92,201,-78,R),d(200.4,-79.6,223.6,-78,R);const L=-7;c(200,224,-67.5,-30,L,{parapets:"we",cuts:{w:[[-67.5,-55]]}}),p(200.4,223.6,-58,-57.4,L,1.15),f(200.4,223.6,-46,-44.6,L,2.1),u(221.4,-64,L,1.9,1.3,1.05,{face:"w"}),u(202.6,-38,L,1.9,1.3,1.05,{face:"e",red:!0}),d(200.4,-31.4,223.6,-30,L);const U=-7.4;c(200,224,-24.6,-10,U,{parapets:"w"}),x("z",223.85,-24.6,-10,U),u(202.4,-16,U,1.9,1.3,1.05,{face:"e"}),d(200.4,-11.4,223.6,-10,U);const G=-8;c(205,227,-5,8.4,G,{parapets:"we"}),u(225,2,G,1.9,1.3,1.05,{face:"w",red:!0}),d(205.4,7,226.6,8.4,G);const D=-8.8;c(196,220,13.8,27,D,{parapets:"we"}),u(198,20,D,1.9,1.3,1.05,{face:"e"}),d(196.4,25.6,219.6,27,D);const H=-7.9;c(200,222,31.4,44,H,{parapets:"we"}),u(220,38,H,1.9,1.3,1.05,{face:"w"}),d(200.4,42.6,221.6,44,H);const Y=-10.1;c(196,222,49.6,62,Y,{parapets:"we"}),u(198.2,56,Y,1.9,1.3,1.05,{face:"e",red:!0}),d(196.4,60.6,221.6,62,Y);const F=-11.1;c(196,224,67.8,100,F,{parapets:"s"}),x("z",196.15,67.8,100,F),x("z",223.85,67.8,100,F),u(198.2,76,F,1.9,1.3,1.05,{face:"e"}),u(221.8,94,F,1.9,1.3,1.05,{face:"w"});const tt=87,V=210;for(let nt=0;nt<12;nt++)for(let ot=0;ot<2;ot++)o(V-6+nt,F,tt-.5+ot*.5,V-5+nt,F+.03,tt+ot*.5,{top:(nt+ot)%2===0?"red":"white"});const j=nt=>{o(nt-.45,F,tt-.45,nt+.45,F+7.2,tt+.45,{top:"red",side:"red"}),o(nt-.7,F,tt-.7,nt+.7,F+.35,tt+.7,{top:"white",side:"white"})};j(V-6.5),j(V+6.5),o(V-7,F+7.2,tt-.5,V+7,F+8.2,tt+.5,{top:"red",side:"red",bottom:"red"}),o(V-7,F+8.2,tt-.55,V+7,F+8.35,tt+.55,{top:"white",side:"white"});const et=t.build(s),Tt=new Co({color:14885419,transparent:!0,opacity:.32,side:En,depthWrite:!1,fog:!1}),Ot=new Fe(new hs(12,7),Tt);Ot.position.set(V,F+3.5+.1,tt),Ot.renderOrder=5,et.add(Ot);const q=new Co({color:16722483,transparent:!0,opacity:.2,depthWrite:!1,fog:!1,blending:Ga}),_t=new Fe(new ui(.55,.9,140,16,1,!0),q);_t.position.set(V,F+70,tt),_t.renderOrder=4,et.add(_t),i.push(Ot,_t),r.push(Tt,Ot.geometry,q,_t.geometry);const At={position:[0,b,2],yaw:0},It=(nt,ot,xt,vt,at)=>({minX:nt,maxX:ot,minZ:xt,maxZ:vt,minY:at-3,maxY:at+9}),Mt=[{id:1,label:"Tutorial complete",trigger:It(-12,12,-84.4,-82.6,E),spawn:{position:[0,E,-87],yaw:0}},{id:2,label:"Rooftop jumps complete",trigger:It(50,52,-163,-139,y),spawn:{position:[54,y,-151],yaw:-As/2}},{id:3,label:"Slide section complete",trigger:It(128,129.6,-163,-139,y),spawn:{position:[131.5,y,-151],yaw:-As/2}},{id:4,label:"Wall run complete",trigger:It(166,167.6,-163,-139,N),spawn:{position:[169,N,-150],yaw:-As/2}},{id:5,label:"Ledge climbed",trigger:It(200,224,-97,-95.4,R),spawn:{position:[204,R,-94.5],yaw:As}},{id:6,label:"Combination complete",trigger:It(200,224,-22.4,-20.8,U),spawn:{position:[212,U,-18],yaw:As}}],Wt={minX:V-14,maxX:V+14,minY:F-3,maxY:F+10,minZ:tt-.4,maxZ:tt+.9},jt=(nt,ot,xt,vt,at,bt,kt)=>({id:nt,trigger:It(ot,xt,vt,at,bt),text:kt}),Bt=[jt("move",-12,12,-13,8,b,"{W}{A}{S}{D} Move   Mouse: look around"),jt("sprint",-12,12,-28,-13,b,"Hold {SHIFT} to sprint"),jt("vault",-12,12,-35.6,-28,b,"{E} Vault low obstacles   or {SPACE} to jump"),jt("slide",-12,12,-50.6,-37,b,"Sprint, then press {C} (or {CTRL}) to slide"),jt("gap1",-12,12,-69.5,-56,b,"Sprint and {SPACE} to jump the gap"),jt("edges",-12,12,-98,-86,E,"Red marks the best take-off points"),jt("air",-9,9,-127,-120,w,"Hold {SPACE} for height, {A}{D} to steer"),jt("slide2",47,59,-163,-139,y,"Slide {C} under red ducts to keep your speed"),jt("vault2",80,87.4,-163,-139,y,"{E} Vault red obstacles"),jt("wall",126,148,-163,-139,y,"Follow the red lane, jump and hold {W} to wall-run"),jt("combo",200,224,-163,-142,R,"Chain it: vault, jump, climb, wall-run, slide"),jt("ledge",200,224,-114,-106.4,R,"Jump at the red ledge to climb it"),jt("wall2",200,224,-92,-80,R,"Run along the red lane, jump and wall-run (wall on your right)"),jt("final",200,224,-24,-12,U,"Final sprint! Keep your speed up"),jt("finish",196,224,70,85,F,"Cross the red gate")],Kt=[[0,b,2],[0,b,-70],[0,E,-100],[0,w,-128],[3,A,-144],[30,_,-151],[83,y,-151],[130,y,-151],[142,y,-160.5],[177,N,-156],[212,R,-151],[212,R,-120],[212,R,-100],[203,R,-85],[212,L,-50],[212,U,-17],[216,G,2],[208,D,20],[211,H,38],[209,Y,56],[210,F,84]],oe=[];let Qt=0;for(let nt=0;nt<Kt.length-1;nt++){const ot=Math.hypot(Kt[nt+1][0]-Kt[nt][0],Kt[nt+1][2]-Kt[nt][2]);oe.push(ot),Qt+=ot}const be=(nt,ot)=>{let xt=0,vt=1/0,at=0;for(let bt=0;bt<Kt.length-1;bt++){const kt=Kt[bt][0],P=Kt[bt][2],Xt=Kt[bt+1][0],Gt=Kt[bt+1][2],Ht=Xt-kt,it=Gt-P,re=Ht*Ht+it*it||1,wt=Math.max(0,Math.min(1,((nt-kt)*Ht+(ot-P)*it)/re)),zt=kt+Ht*wt,T=P+it*wt,v=(nt-zt)*(nt-zt)+(ot-T)*(ot-T);v<vt&&(vt=v,xt=at+oe[bt]*wt),at+=oe[bt]}return xt/Qt},xe=Math.min(b,E,w,A,_,y,N,R,L,U,G,D,H,Y,F);return{group:et,world:e,start:At,checkpoints:Mt,finish:Wt,finishCenter:[V,F,tt],hints:Bt,buildings:n,route:Kt,progressAt:be,lowestRoofY:xe,triangleCount:t.triangleCount,dispose(){et.removeFromParent();for(const nt of et.children)nt instanceof Fe&&!i.includes(nt)&&nt.geometry.dispose();for(const nt of r)nt.dispose();e.clear(),t.clear()}}}const Dt=512,de=Dt/2,bi=Dt/qh,gx=8,en=s=>[s>>16&255,s>>8&255,s&255],ci=(s,t=1)=>`rgba(${Math.round(s[0])},${Math.round(s[1])},${Math.round(s[2])},${t})`;function Xn(s){let t=s>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function Cr(s,t,e,n){const i=Xn(n),r=new Float32Array(Dt*Dt);let a=1;for(let h=0;h<e;h++){const d=s<<h,u=t<<h,m=new Float32Array(d*u);for(let g=0;g<m.length;g++)m[g]=i();for(let g=0;g<Dt;g++){const x=g*u/Dt,p=Math.floor(x),f=x-p,M=f*f*(3-2*f),b=p%u*d,E=(p+1)%u*d;for(let w=0;w<Dt;w++){const A=w*d/Dt,_=Math.floor(A),y=A-_,N=y*y*(3-2*y),R=_%d,L=(_+1)%d,U=m[b+R]+(m[b+L]-m[b+R])*N,G=m[E+R]+(m[E+L]-m[E+R])*N;r[g*Dt+w]+=a*(U+(G-U)*M)}}a*=.5}let o=1/0,l=-1/0;for(let h=0;h<r.length;h++)r[h]<o&&(o=r[h]),r[h]>l&&(l=r[h]);const c=1/(l-o);for(let h=0;h<r.length;h++)r[h]=(r[h]-o)*c;return r}function Yn(s,t,e,n=[1,1,1]){const i=s.createImageData(Dt,Dt),r=i.data;for(let a=0,o=0;a<Dt*Dt;a++,o+=4){let l=0;for(let c=0;c<e.length;c++)l+=(e[c].field[a]-.5)*e[c].amp;r[o]=t[0]+l*n[0],r[o+1]=t[1]+l*n[1],r[o+2]=t[2]+l*n[2],r[o+3]=255}s.putImageData(i,0,0)}function _x(s,t,e){const n=s.getImageData(0,0,Dt,Dt),i=n.data;for(let r=0,a=0;r<Dt*Dt;r++,a+=4){const o=(t[r]-.5)*e;i[a]+=o,i[a+1]+=o,i[a+2]+=o}s.putImageData(n,0,0)}function eu(s,t){for(let e=-Dt;e<=Dt;e+=Dt)for(let n=-Dt;n<=Dt;n+=Dt)s.save(),s.translate(n,e),t(),s.restore()}function Yr(s,t,e,n,i){for(let r=-Dt;r<=Dt;r+=Dt)for(let a=-Dt;a<=Dt;a+=Dt){const o=t+a,l=e+r;o<Dt&&o+n>0&&l<Dt&&l+i>0&&s.fillRect(o,l,n,i)}}function we(s,t,e,n,i="both",r=0){s.fillStyle=n;for(let a=0;a<Dt;a+=t)i!=="y"&&Yr(s,a+r-e/2,0,e,Dt),i!=="x"&&Yr(s,0,a+r-e/2,Dt,e)}function ds(s,t,e,n,i,r="both"){for(let a=0;a<Dt;a+=t)r!=="y"&&$c(s,!0,a,e,n,i),r!=="x"&&$c(s,!1,a,e,n,i)}function $c(s,t,e,n,i,r){const a=n/2;eu(s,()=>{const o=t?s.createLinearGradient(e-a,0,e+a,0):s.createLinearGradient(0,e-a,0,e+a);o.addColorStop(0,ci(i,0)),o.addColorStop(.5,ci(i,r)),o.addColorStop(1,ci(i,0)),s.fillStyle=o,t?s.fillRect(e-a,0,n,Dt):s.fillRect(0,e-a,Dt,n)})}function Ws(s,t,e,n,i){for(let r=0;r<e;r++){const a=t()*Dt,o=t()*Dt,l=3+t()*9,c=70+t()*190,h=i*(.4+t()*.6);eu(s,()=>{const d=s.createLinearGradient(0,o,0,o+c);d.addColorStop(0,ci(n,h)),d.addColorStop(1,ci(n,0)),s.fillStyle=d,s.fillRect(a,o,l,c)})}}function qr(s,t,e,n,i){s.fillStyle=ci(n,i);for(let r=0;r<e;r++){const a=t()<.2?2:1;s.fillRect(2+t()*(Dt-6),2+t()*(Dt-6),a,a)}}function Xs(s,t,e,n){const i=Dt/t;for(let r=0;r<t;r++)for(let a=0;a<t;a++){const o=e()*2-1;s.fillStyle=o>0?`rgba(255,255,255,${o*n})`:`rgba(0,0,0,${-o*n})`,s.fillRect(a*i,r*i,i,i)}}function Cn(){const s=document.createElement("canvas");s.width=Dt,s.height=Dt;const t=s.getContext("2d");if(!t)throw new Error("Materials: 2D canvas is unavailable");return{canvas:s,ctx:t}}function tl(s,t){const e=Cn();return e.ctx.fillStyle=`rgb(255,${Math.round(s*255)},${Math.round(t*255)})`,e.ctx.fillRect(0,0,Dt,Dt),e}const Kr=(s,t)=>`rgb(255,${Math.round(s*255)},${Math.round(t*255)})`;function xx(){return{grain:Cr(128,128,2,11),mottle:Cr(8,8,4,23),dirt:Cr(3,3,4,37),brushed:Cr(2,192,2,41)}}function vx(s){const{canvas:t,ctx:e}=Cn(),n=Xn(101);return Yn(e,en(15988216),[{field:s.mottle,amp:7},{field:s.dirt,amp:5},{field:s.grain,amp:4}],[1,1,1.15]),Xs(e,2,n,.012),Ws(e,n,14,[110,124,146],.07),ds(e,de,9,[110,126,150],.08),we(e,de,2,"rgba(112,128,152,0.34)"),we(e,de,1.5,"rgba(255,255,255,0.7)","both",2.2),t}function Mx(s){const{canvas:t,ctx:e}=Cn(),n=Xn(202);return Yn(e,en(14541286),[{field:s.mottle,amp:14},{field:s.dirt,amp:10},{field:s.grain,amp:8}],[1,1,1.12]),Xs(e,2,n,.03),ds(e,de,18,[92,106,128],.18),we(e,bi,1,"rgba(120,134,156,0.10)"),we(e,de,4,"rgba(96,110,132,0.50)"),we(e,de,2,"rgba(255,255,255,0.65)","both",4),Ws(e,n,10,[100,114,136],.06),qr(e,n,900,[90,100,120],.2),qr(e,n,500,[255,255,255],.5),t}function Sx(s){const{canvas:t,ctx:e}=Cn(),n=Xn(303);Yn(e,en(11844290),[{field:s.mottle,amp:24},{field:s.dirt,amp:16},{field:s.grain,amp:12}],[1,1,1.1]),Xs(e,4,n,.04),we(e,bi/2,1.5,"rgba(70,80,96,0.16)","y"),we(e,bi/2,1,"rgba(255,255,255,0.12)","y",2),ds(e,de,8,[60,70,88],.16),we(e,de,3,"rgba(62,72,90,0.42)"),Ws(e,n,18,[64,74,92],.1);for(const i of[de/2,de+de/2])for(const r of[bi/2,bi*1.5,bi*2.5,bi*3.5])e.fillStyle="rgba(255,255,255,0.18)",e.beginPath(),e.arc(i,r+1.2,3.6,0,Math.PI*2),e.fill(),e.fillStyle="rgba(50,58,72,0.62)",e.beginPath(),e.arc(i,r,3.2,0,Math.PI*2),e.fill();return qr(e,n,700,[60,68,84],.25),t}function yx(s){const{canvas:t,ctx:e}=Cn(),n=Xn(404);return Yn(e,en(13226458),[{field:s.brushed,amp:14},{field:s.mottle,amp:8},{field:s.grain,amp:3}],[1,1,1.1]),Xs(e,2,n,.02),ds(e,de,8,[90,104,126],.14),we(e,de,1.5,"rgba(88,102,124,0.45)"),we(e,de,1.5,"rgba(255,255,255,0.45)","both",2),t}const Qi={paneW:218,paneY0:60,paneY1:346,centres:[de/2,de+de/2]};function Ex(s){const{canvas:t,ctx:e}=Cn(),n=Xn(505);Yn(e,en(15725302),[{field:s.mottle,amp:8},{field:s.dirt,amp:6},{field:s.grain,amp:4}],[1,1,1.12]),Ws(e,n,10,[110,124,146],.08);const i=(Qi.paneY1+Dt+Qi.paneY0)/2;e.fillStyle="rgba(112,128,152,0.20)",Yr(e,0,i,Dt,1.5);const{paneW:r,paneY0:a,paneY1:o}=Qi,l=o-a;Qi.centres.forEach((h,d)=>{const u=h-r/2;e.fillStyle="rgba(70,86,110,0.40)",e.fillRect(u-5,a-5,r+10,l+10);const m=e.createLinearGradient(0,a,0,o),g=d===0?0:7;m.addColorStop(0,`rgb(${142+g},${176+g},${210+g})`),m.addColorStop(.55,`rgb(${88+g},${118+g},${152+g})`),m.addColorStop(1,`rgb(${54+g},${78+g},${108+g})`),e.fillStyle=m,e.fillRect(u,a,r,l),e.save(),e.beginPath(),e.rect(u,a,r,l),e.clip(),e.fillStyle="rgba(255,255,255,0.10)",e.beginPath(),e.moveTo(u+28,o),e.lineTo(u+84,o),e.lineTo(u+84+l*.55,a),e.lineTo(u+28+l*.55,a),e.closePath(),e.fill(),e.fillStyle="rgba(255,255,255,0.06)",e.beginPath(),e.moveTo(u+110,o),e.lineTo(u+126,o),e.lineTo(u+126+l*.55,a),e.lineTo(u+110+l*.55,a),e.closePath(),e.fill();const x=e.createLinearGradient(0,a,0,a+26);x.addColorStop(0,"rgba(14,24,44,0.55)"),x.addColorStop(1,"rgba(14,24,44,0)"),e.fillStyle=x,e.fillRect(u,a,r,26),e.restore(),e.strokeStyle="rgba(36,50,74,0.92)",e.lineWidth=3,e.strokeRect(u+1.5,a+1.5,r-3,l-3);const p=e.createLinearGradient(0,o+7,0,o+30);p.addColorStop(0,"rgba(100,116,142,0.42)"),p.addColorStop(1,"rgba(100,116,142,0)"),e.fillStyle=p,e.fillRect(u-6,o+7,r+12,23),e.fillStyle="rgb(252,253,254)",e.fillRect(u-6,o,r+12,7)});for(const h of Qi.centres)e.fillStyle="rgba(255,255,255,0.45)",e.fillRect(h-r/2-6,a-5,3,o-a+12),e.fillStyle="rgba(96,112,138,0.22)",e.fillRect(h+r/2+4,a-5,3,o-a+12);const c=tl(.88,0);c.ctx.fillStyle=Kr(.16,.55);for(const h of Qi.centres)c.ctx.fillRect(h-r/2,a,r,l);return{map:t,orm:c.canvas}}function bx(s){const{canvas:t,ctx:e}=Cn(),n=Xn(606),i=408,r=12;Yn(e,en(8368612),[{field:s.grain,amp:4},{field:s.mottle,amp:6}]),[[en(10275056),en(7317213)],[en(9683436),en(6987736)]].forEach(([c,h],d)=>{const u=d*de+r/2,m=de-r,g=e.createLinearGradient(0,0,0,i);g.addColorStop(0,ci(c)),g.addColorStop(1,ci(h)),e.fillStyle=g,e.fillRect(u,0,m,i),e.save(),e.beginPath(),e.rect(u,0,m,i),e.clip(),e.fillStyle="rgba(255,255,255,0.09)",e.beginPath(),e.moveTo(u+m*.15,i),e.lineTo(u+m*.42,i),e.lineTo(u+m*.42+190,0),e.lineTo(u+m*.15+190,0),e.closePath(),e.fill(),e.restore()});const o=e.createLinearGradient(0,i,0,Dt);o.addColorStop(0,"rgb(86,128,176)"),o.addColorStop(1,"rgb(64,100,146)"),e.fillStyle=o,e.fillRect(0,i,Dt,Dt-i),we(e,Dt,5,"rgba(228,238,248,0.95)","y"),we(e,Dt,2,"rgba(40,70,110,0.55)","y",5),we(e,de,r,"rgb(214,228,242)","x"),we(e,de,2,"rgba(60,92,132,0.55)","x",r/2+1),we(e,de,2,"rgba(255,255,255,0.8)","x",-r/2-1),Ws(e,n,6,[40,70,110],.06);const l=tl(.1,.92);l.ctx.fillStyle=Kr(.32,.6),l.ctx.fillRect(0,i,Dt,Dt-i),l.ctx.fillStyle=Kr(.4,.75);for(let c=0;c<Dt;c+=de)Yr(l.ctx,c-r/2,0,r,Dt);return{map:t,orm:l.canvas}}function wx(s){const{canvas:t,ctx:e}=Cn(),n=Xn(707);return Yn(e,en(14820139),[{field:s.mottle,amp:12},{field:s.grain,amp:7}],[1,.4,.4]),Xs(e,2,n,.02),ds(e,de,8,[110,8,14],.18),we(e,de,2,"rgba(120,8,16,0.38)"),we(e,de,1.5,"rgba(255,120,120,0.22)","both",2),qr(e,n,400,[255,150,150],.18),t}function Tx(s){const{canvas:t,ctx:e}=Cn(),n=Xn(808);Yn(e,en(3883080),[{field:s.mottle,amp:13},{field:s.grain,amp:9},{field:s.brushed,amp:6}],[1,1,1.1]),ds(e,de,8,[10,14,20],.35),we(e,de,3,"rgba(14,18,24,0.7)"),we(e,de,1.5,"rgba(170,184,204,0.14)","both",3),e.lineWidth=1;for(let i=0;i<40;i++){e.strokeStyle=`rgba(190,204,224,${.03+n()*.07})`;const r=4+n()*(Dt-80),a=4+n()*(Dt-80);e.beginPath(),e.moveTo(r,a),e.lineTo(r+10+n()*60,a+(n()-.5)*24),e.stroke()}return t}function Ax(s){const{canvas:t,ctx:e}=Cn(),n=16,i=Dt/n,r=i*.37;Yn(e,en(2764598),[{field:s.mottle,amp:16},{field:s.grain,amp:10}],[1,1,1.1]);const a=tl(.5,.62);for(let o=0;o<n;o++)for(let l=0;l<n;l++){const c=l*i+i/2,h=o*i+i/2;e.fillStyle="rgba(190,205,225,0.13)",e.fillRect(l*i,o*i,i,1.5),e.fillRect(l*i,o*i,1.5,i),e.fillStyle="rgba(0,0,0,0.30)",e.fillRect(l*i,(o+1)*i-1.5,i,1.5),e.fillRect((l+1)*i-1.5,o*i,1.5,i),e.fillStyle="rgb(22,26,32)",e.beginPath(),e.arc(c,h,r+1.6,0,Math.PI*2),e.fill();const d=e.createRadialGradient(c+2.5,h+3,1,c,h,r);d.addColorStop(0,"rgb(210,218,228)"),d.addColorStop(.65,"rgb(172,182,196)"),d.addColorStop(1,"rgb(104,114,130)"),e.fillStyle=d,e.beginPath(),e.arc(c,h,r,0,Math.PI*2),e.fill(),a.ctx.fillStyle=Kr(.9,0),a.ctx.beginPath(),a.ctx.arc(c,h,r+1.6,0,Math.PI*2),a.ctx.fill()}return _x(e,s.grain,22),{map:t,orm:a.canvas}}function Jc(s,t){const e=new Th(s);return e.colorSpace=t?Xe:Bn,e.wrapS=Ri,e.wrapT=Ri,e.anisotropy=gx,e.generateMipmaps=!0,e.minFilter=kn,e.magFilter=Ye,e}function Rx(){const s=[],t=d=>{const u=Jc(d,!0);return s.push(u),u},e=d=>{const u=Jc(d,!1);return s.push(u),u},n=xx(),i=new Map;i.set("white",new Ke({name:"rf-white",map:t(vx(n)),roughness:.9,metalness:0})),i.set("roof",new Ke({name:"rf-roof",map:t(Mx(n)),roughness:.95,metalness:0})),i.set("concrete",new Ke({name:"rf-concrete",map:t(Sx(n)),roughness:.93,metalness:0})),i.set("trim",new Ke({name:"rf-trim",map:t(yx(n)),roughness:.45,metalness:.3}));const r=Ex(n),a=e(r.orm);i.set("facade",new Ke({name:"rf-facade",map:t(r.map),roughnessMap:a,metalnessMap:a,roughness:1,metalness:1}));const o=bx(n),l=e(o.orm);i.set("glass",new Ke({name:"rf-glass",map:t(o.map),roughnessMap:l,metalnessMap:l,roughness:1,metalness:1,color:new Nt(1.3,1.3,1.3)})),i.set("red",new Ke({name:"rf-red",map:t(wx(n)),roughness:.5,metalness:0,emissive:new Nt(14820139),emissiveIntensity:.08})),i.set("darkGray",new Ke({name:"rf-darkGray",map:t(Tx(n)),roughness:.55,metalness:.35}));const c=Ax(n),h=e(c.orm);return i.set("grate",new Ke({name:"rf-grate",map:t(c.map),roughnessMap:h,metalnessMap:h,roughness:1,metalness:1})),i.set("black",new Ke({name:"rf-black",color:1316635,roughness:.8,metalness:0})),{get(d){const u=i.get(d);if(!u)throw new Error(`Materials: unknown kind "${d}"`);return u},dispose(){for(const d of i.values())d.dispose();i.clear();for(const d of s)d.dispose();s.length=0}}}const Qc=(s,t,e)=>s<t?t:s>e?e:s;function nu(s){const t=s??{},e=(n,i)=>typeof n=="number"&&Number.isFinite(n)?n:i;return{mouseSensitivity:Qc(e(t.mouseSensitivity,Ti.mouseSensitivity),.2,3),reduceMotion:typeof t.reduceMotion=="boolean"?t.reduceMotion:Ti.reduceMotion,volume:Qc(e(t.volume,Ti.volume),0,1)}}function iu(s){try{return window.localStorage.getItem(s)}catch{return null}}function su(s,t){try{window.localStorage.setItem(s,t)}catch{}}function Cx(){const s=iu(Jr.settings);if(!s)return{...Ti};try{return nu(JSON.parse(s))}catch{return{...Ti}}}function Px(s){su(Jr.settings,JSON.stringify(s))}function Lx(){const s=iu(Jr.bestTime);if(s===null)return null;const t=Number(s);return Number.isFinite(t)&&t>0?t:null}class Dx{phase="menu";runTime=0;runStarted=!1;bestTime=Lx();settings=Cx();resetRun(){this.runTime=0,this.runStarted=!1}completeRun(){const t=this.runTime,e=this.bestTime,n=e===null||t<e;return n&&(this.bestTime=t,su(Jr.bestTime,String(t))),{time:t,best:this.bestTime??t,newBest:n}}}const jc=Math.ceil(Yh/ni)+1,th=1.75,Ix=24;class Nx{constructor(t,e){this.canvas=t,this.uiRoot=e,this.renderer=new Tg({canvas:t,antialias:!0,powerPreference:"high-performance"}),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,th)),this.renderer.autoClear=!1,this.renderer.setSize(window.innerWidth,window.innerHeight,!1),this.materials=Rx(),this.environment=ux(this.renderer,this.scene),this.level=mx(this.materials),this.scene.add(this.level.group),this.city=tx(this.scene,{exclude:this.level.buildings.map(n=>({rect:n.rect,topY:n.topY}))}),this.player=new b_(this.level.world),this.cameraRig=new Zg(window.innerWidth/Math.max(1,window.innerHeight)),this.cameraRig.reduceMotion=this.state.settings.reduceMotion,this.body=new g_,this.body.setSunDirection(this.environment.sunDirection),this.checkpoints=new D_(this.level.start,this.level.checkpoints,this.level.hints),this.input=new Yg(t),this.input.onLockChange=n=>{!n&&this.state.phase==="playing"&&this.pause()},this.input.onLockError=()=>{this.state.phase==="playing"&&(this.input.unlockedLook=!0)},this.input.onRestartKey=()=>{this.state.phase==="playing"&&this.respawnAtCheckpoint()},this.input.attach(),this.audio=new Wg(this.state.settings.volume),this.hud=new R_(e),this.hud.setVisible(!1),this.menu=new L_(e,this.state.settings,{onStart:()=>this.startRun(),onResume:()=>this.resume(),onRestartRun:()=>this.startRun(),onRestartCheckpoint:()=>{this.respawnAtCheckpoint(),this.resume()},onQuitToMenu:()=>this.showMainMenu(),onSettingsChange:n=>this.applySettings(n)}),window.addEventListener("resize",this.onResize),window.addEventListener("keydown",this.onKeyDown),document.addEventListener("visibilitychange",this.onVisibility),t.addEventListener("click",this.onCanvasClick),e.addEventListener("click",this.onUiClick),this.showMainMenu(),this.lastTime=performance.now(),this.rafId=requestAnimationFrame(this.frame)}canvas;uiRoot;state=new Dx;renderer;scene=new qo;materials;environment;level;city;player;cameraRig;body;input;audio;hud;menu;checkpoints;rafId=0;lastTime=0;accumulator=0;menuTime=0;disposed=!1;look={x:0,y:0};menuLookAt=new O;startRun(){this.audio.unlock(),this.state.resetRun(),this.checkpoints.reset(),this.player.respawn(this.level.start),this.player.hasMoved=!1,this.cameraRig.reset(),this.accumulator=0,this.player.events.length=0,this.hud.setTimer(0),this.hud.setProgress(0),this.hud.setHint(null),this.hud.setVisible(!0),this.beginPlaying()}resume(){this.audio.unlock(),this.beginPlaying()}beginPlaying(){this.state.phase="playing",this.menu.hide(),this.input.clear(),this.input.enabled=!0,this.input.unlockedLook=!1,this.input.requestLock(),this.audio.setPaused(!1),this.lastTime=performance.now()}pause(){this.state.phase==="playing"&&(this.state.phase="paused",this.input.enabled=!1,this.input.clear(),this.input.exitLock(),this.audio.setPaused(!0),this.menu.showPause())}showMainMenu(){this.state.phase="menu",this.input.enabled=!1,this.input.clear(),this.input.exitLock(),this.audio.setPaused(!0),this.hud.setVisible(!1),this.hud.setHint(null),this.menuTime=0,this.cameraRig.camera.fov=Ge.baseFov,this.cameraRig.camera.updateProjectionMatrix(),this.menu.showMain(this.state.bestTime)}finishRun(){this.state.phase="finished",this.input.enabled=!1,this.input.clear(),this.input.exitLock(),this.audio.setPaused(!1),this.audio.playFinish(),this.hud.setHint(null),this.hud.flash("finish"),this.menu.showFinish(this.state.completeRun())}respawnAtCheckpoint(){this.player.respawn(this.checkpoints.spawn),this.cameraRig.reset(),this.accumulator=0,this.hud.flash("respawn")}applySettings(t){const e=nu(t);this.state.settings=e,Px(e),this.cameraRig.reduceMotion=e.reduceMotion,this.audio.setVolume(e.volume)}frame=t=>{if(this.disposed)return;this.rafId=requestAnimationFrame(this.frame);const e=Math.min(Math.max((t-this.lastTime)/1e3,0),Yh);switch(this.lastTime=t,this.state.phase){case"playing":this.updatePlaying(e);break;case"menu":this.updateMenu(e);break;default:this.environment.update(e,this.player.position,this.cameraRig.camera);break}this.render()};updatePlaying(t){this.input.consumeLook(this.look),this.player.applyLook(this.look.x,this.look.y,this.state.settings.mouseSensitivity),this.accumulator+=t;let e=0;const n=this.input.poll();for(;this.accumulator>=ni&&e<jc&&this.state.phase==="playing";)this.stepFixed(n),n.jumpPressed=!1,n.slidePressed=!1,n.vaultPressed=!1,this.input.consumeEdges(),this.accumulator-=ni,e++;e>=jc&&(this.accumulator=0);const i=Math.min(1,this.accumulator/ni);this.presentFrame(t,i)}stepFixed(t){const e=this.player;e.fixedUpdate(ni,t),!this.state.runStarted&&e.hasMoved&&(this.state.runStarted=!0),this.state.runStarted&&(this.state.runTime+=ni);const n=e.position,i=this.checkpoints.update(n.x,n.y,n.z);i&&this.onCheckpoint(i);const r=this.level.finish;if(n.x>=r.minX&&n.x<=r.maxX&&n.y>=r.minY&&n.y<=r.maxY&&n.z>=r.minZ&&n.z<=r.maxZ){this.finishRun();return}const a=Math.max(this.level.lowestRoofY-J.killBelowRoute,this.checkpoints.spawn.position[1]-Ix);n.y<a&&this.respawnAtCheckpoint()}onCheckpoint(t){this.hud.showCheckpoint(t.id,this.checkpoints.total,this.state.runTime),this.audio.playCheckpoint()}presentFrame(t,e){const n=this.player.getView(e),i=this.player.events;if(i.length>0){this.cameraRig.handleEvents(i);for(const a of i)this.audio.handleEvent(a);i.length=0}this.cameraRig.update(t,n),this.environment.update(t,n.position,this.cameraRig.camera),this.body.update(t,n,this.cameraRig.camera,this.state.settings.reduceMotion);const r={horizontalSpeed:n.horizontalSpeed,verticalSpeed:n.velocity.y,sprinting:n.sprinting,grounded:n.grounded,sliding:n.mode==="slide",wallRunning:n.mode==="wallrun",paused:this.state.phase!=="playing"};this.audio.update(t,r),this.hud.setTimer(this.state.runTime),this.hud.setSpeed(n.horizontalSpeed),this.hud.setProgress(this.level.progressAt(n.position.x,n.position.z)),this.hud.setHint(this.checkpoints.hintAt(n.position.x,n.position.y,n.position.z))}updateMenu(t){this.menuTime+=t,this.player.events.length=0;const e=this.menuTime,n=this.cameraRig.camera;n.position.set(-6+Math.sin(e*.11)*2.5,2.1+Math.sin(e*.17)*.12,-44+Math.sin(e*.07)*3),this.menuLookAt.set(7+Math.sin(e*.09)*5,3.6+Math.sin(e*.13)*.6,-110),n.up.set(0,1,0),n.lookAt(this.menuLookAt),n.updateMatrixWorld(),this.environment.update(t,n.position,n)}render(){const t=this.renderer,e=this.cameraRig.camera;t.clear(),t.render(this.scene,e),this.state.phase!=="menu"&&(t.clearDepth(),t.render(this.body.scene,e))}onResize=()=>{const t=window.innerWidth,e=Math.max(1,window.innerHeight);this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,th)),this.renderer.setSize(t,e,!1),this.cameraRig.setAspect(t/e)};onKeyDown=t=>{t.code==="Escape"&&this.state.phase==="playing"&&this.pause()};onVisibility=()=>{document.hidden&&this.pause()};onCanvasClick=()=>{this.state.phase==="playing"&&!this.input.locked&&this.input.requestLock()};onUiClick=t=>{const e=t.target;e&&e.closest("button")&&(this.audio.unlock(),this.audio.playUiClick())};debugStart(){this.state.resetRun(),this.checkpoints.reset(),this.player.respawn(this.level.start),this.player.hasMoved=!1,this.cameraRig.reset(),this.accumulator=0,this.player.events.length=0,this.menu.hide(),this.hud.setVisible(!0),this.state.phase="playing",this.input.enabled=!1,this.input.sim={}}debugTeleport(t,e,n,i=0){this.player.respawn({position:[t,e,n],yaw:i}),this.cameraRig.reset()}debugSimulate(t,e={}){const n=Math.max(1,Math.round(t/ni));e.yaw!==void 0&&(this.player.yaw=e.yaw),e.pitch!==void 0&&(this.player.pitch=e.pitch);for(let i=0;i<n&&this.state.phase==="playing";i++){const r={moveX:e.moveX??0,moveY:e.moveY??0,sprint:e.sprint??!1,jumpHeld:e.jumpHeld??!1,slideHeld:e.slideHeld??!1,jumpPressed:i===0&&(e.jumpPressed??!1),slidePressed:i===0&&(e.slidePressed??!1),vaultPressed:i===0&&(e.vaultPressed??!1)};this.stepFixed(r)}return this.presentFrame(ni*n,1),this.debugState()}debugState(){const t=this.player;return{phase:this.state.phase,mode:t.mode,x:t.position.x,y:t.position.y,z:t.position.z,vx:t.phys.vel.x,vy:t.phys.vel.y,vz:t.phys.vel.z,speed:Math.hypot(t.phys.vel.x,t.phys.vel.z),yaw:t.yaw,pitch:t.pitch,grounded:t.phys.grounded,time:this.state.runTime,checkpoint:this.checkpoints.reached,checkpoints:this.checkpoints.total}}dispose(){this.disposed||(this.disposed=!0,cancelAnimationFrame(this.rafId),window.removeEventListener("resize",this.onResize),window.removeEventListener("keydown",this.onKeyDown),document.removeEventListener("visibilitychange",this.onVisibility),this.canvas.removeEventListener("click",this.onCanvasClick),this.uiRoot.removeEventListener("click",this.onUiClick),this.input.detach(),this.menu.dispose(),this.hud.dispose(),this.audio.dispose(),this.body.dispose(),this.city.dispose(),this.level.dispose(),this.environment.dispose(),this.materials.dispose(),this.renderer.dispose())}}function Ux(s,t){const e=document.createElement("div");e.className="rf-fatal",e.textContent=t,s.appendChild(e)}function Fx(){const s=document.getElementById("game"),t=document.getElementById("ui");if(!s||!t)throw new Error("Missing #game canvas or #ui overlay in index.html");try{window.game=new Nx(s,t)}catch(e){console.error("ROOFTOP FLOW failed to start",e),t.style.pointerEvents="auto",Ux(t,"ROOFTOP FLOW needs WebGL 2 in a modern desktop browser. Enable hardware acceleration and reload the page.")}}Fx();
