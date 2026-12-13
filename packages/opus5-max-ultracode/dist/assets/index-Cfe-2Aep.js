(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))i(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const a of r.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&i(a)}).observe(document,{childList:!0,subtree:!0});function e(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function i(s){if(s.ep)return;s.ep=!0;const r=e(s);fetch(s.href,r)}})();const Ll="187",zf=0,mc=1,Hf=2,la=1,Au=2,ar=3,qi=0,rn=1,qn=2,Wi=0,cr=1,Oo=2,gc=3,_c=4,Gf=5,xs=100,Vf=101,Wf=102,Xf=103,qf=104,Yf=200,Kf=201,Zf=202,$f=203,wu=204,Ru=205,Jf=206,Qf=207,jf=208,td=209,ed=210,nd=211,id=212,sd=213,rd=214,Bo=0,ko=1,zo=2,ur=3,Ho=4,Go=5,Vo=6,Wo=7,Cu=0,ad=1,od=2,si=0,Il=1,Dl=2,Nl=3,Pa=4,Ul=5,Fl=6,Ol=7,Pu=300,ys=301,fr=302,Ha=303,Ga=304,zi=1e3,Dn=1001,Xo=1002,He=1003,ld=1004,br=1005,Oe=1006,Va=1007,xi=1008,xn=1009,Lu=1010,Iu=1011,dr=1012,Bl=1013,Kn=1014,Nn=1015,an=1016,kl=1017,zl=1018,Ts=1020,Du=35902,Nu=35899,Uu=1021,Fu=1022,Yn=1023,yi=1026,Mi=1027,Hl=1028,Gl=1029,Yi=1030,Vl=1031,Wl=1033,ca=33776,ha=33777,ua=33778,fa=33779,qo=35840,Yo=35841,Ko=35842,Zo=35843,$o=36196,Jo=37492,Qo=37496,jo=37488,tl=37489,xa=37490,el=37491,nl=37808,il=37809,sl=37810,rl=37811,al=37812,ol=37813,ll=37814,cl=37815,hl=37816,ul=37817,fl=37818,dl=37819,pl=37820,ml=37821,gl=36492,_l=36494,vl=36495,xl=36283,Ml=36284,Ma=36285,Sl=36286,cd=3200,El=0,hd=1,_i="",$e="srgb",Sa="srgb-linear",Ea="linear",jt="srgb",Wa=7680,ud=519,fd=512,dd=513,pd=514,Ou=515,md=516,gd=517,Bu=518,ku=519,_d=35044,vc="300 es",Un=2e3,pr=2001;function vd(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function ya(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function xd(){const n=ya("canvas");return n.style.display="block",n}const xc={};function Mc(...n){const t="THREE."+n.shift();console.log(t,...n)}function zu(n){const t=n[0];if(typeof t=="string"&&t.startsWith("TSL:")){const e=n[1];e&&e.isStackTrace?n[0]+=" "+e.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function It(...n){n=zu(n);const t="THREE."+n.shift();{const e=n[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...n)}}function Qt(...n){n=zu(n);const t="THREE."+n.shift();{const e=n[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...n)}}function da(...n){const t=n.join(" ");t in xc||(xc[t]=!0,It(...n))}function Md(n,t,e){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(t,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:i()}}setTimeout(r,e)})}const Sd={[Bo]:Bo,[zo]:Vo,[Ho]:Ho,[ur]:Go,[ko]:ko,[Vo]:zo,[Wo]:Wo,[Go]:ur};class $i{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){const i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){const i=this._listeners;if(i===void 0)return;const s=i[t];if(s!==void 0){const r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){const e=this._listeners;if(e===void 0)return;const i=e[t.type];if(i!==void 0){t.target=this;const s=i.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}}const qe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Xa=Math.PI/180,yl=180/Math.PI;function Mr(){const n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(qe[n&255]+qe[n>>8&255]+qe[n>>16&255]+qe[n>>24&255]+"-"+qe[t&255]+qe[t>>8&255]+"-"+qe[t>>16&15|64]+qe[t>>24&255]+"-"+qe[e&63|128]+qe[e>>8&255]+"-"+qe[e>>16&255]+qe[e>>24&255]+qe[i&255]+qe[i>>8&255]+qe[i>>16&255]+qe[i>>24&255]).toLowerCase()}function Kt(n,t,e){return Math.max(t,Math.min(e,n))}function Ed(n,t){return(n%t+t)%t}function qa(n,t,e){return(1-e)*n+e*t}function yd(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function Xl(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Td(n,t){if(t.constructor===Float32Array)return n;const e=Xl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/e,-1)}function bd(n,t){if(t.constructor===Float32Array)return n;const e=Xl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*e)}class Dt{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const e=this.x,i=this.y,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6],this.y=s[1]*e+s[4]*i+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Kt(this.x,t.x,e.x),this.y=Kt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Kt(this.x,t,e),this.y=Kt(this.y,t,e),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Kt(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const i=this.dot(t)/e;return Math.acos(Kt(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){const i=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*i-a*s+t.x,this.y=r*s+a*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Ti{constructor(t=0,e=0,i=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=s}static slerpFlat(t,e,i,s,r,a,o){let l=i[s+0],c=i[s+1],h=i[s+2],f=i[s+3],u=r[a+0],d=r[a+1],_=r[a+2],M=r[a+3];if(f!==M||l!==u||c!==d||h!==_){let m=l*u+c*d+h*_+f*M;m<0&&(u=-u,d=-d,_=-_,M=-M,m=-m);let p=1-o;if(m<.9995){const v=Math.acos(m),E=Math.sin(v);p=Math.sin(p*v)/E,o=Math.sin(o*v)/E,l=l*p+u*o,c=c*p+d*o,h=h*p+_*o,f=f*p+M*o}else{l=l*p+u*o,c=c*p+d*o,h=h*p+_*o,f=f*p+M*o;const v=1/Math.sqrt(l*l+c*c+h*h+f*f);l*=v,c*=v,h*=v,f*=v}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=f}static multiplyQuaternionsFlat(t,e,i,s,r,a){const o=i[s],l=i[s+1],c=i[s+2],h=i[s+3],f=r[a],u=r[a+1],d=r[a+2],_=r[a+3];return t[e]=o*_+h*f+l*d-c*u,t[e+1]=l*_+h*u+c*f-o*d,t[e+2]=c*_+h*d+o*u-l*f,t[e+3]=h*_-o*f-l*u-c*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,s){return this._x=t,this._y=e,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){const i=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(i/2),h=o(s/2),f=o(r/2),u=l(i/2),d=l(s/2),_=l(r/2);switch(a){case"XYZ":this._x=u*h*f+c*d*_,this._y=c*d*f-u*h*_,this._z=c*h*_+u*d*f,this._w=c*h*f-u*d*_;break;case"YXZ":this._x=u*h*f+c*d*_,this._y=c*d*f-u*h*_,this._z=c*h*_-u*d*f,this._w=c*h*f+u*d*_;break;case"ZXY":this._x=u*h*f-c*d*_,this._y=c*d*f+u*h*_,this._z=c*h*_+u*d*f,this._w=c*h*f-u*d*_;break;case"ZYX":this._x=u*h*f-c*d*_,this._y=c*d*f+u*h*_,this._z=c*h*_-u*d*f,this._w=c*h*f+u*d*_;break;case"YZX":this._x=u*h*f+c*d*_,this._y=c*d*f+u*h*_,this._z=c*h*_-u*d*f,this._w=c*h*f-u*d*_;break;case"XZY":this._x=u*h*f-c*d*_,this._y=c*d*f-u*h*_,this._z=c*h*_+u*d*f,this._w=c*h*f+u*d*_;break;default:It("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){const i=e/2,s=Math.sin(i);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){const e=t.elements,i=e[0],s=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],h=e[6],f=e[10],u=i+o+f;if(u>0){const d=.5/Math.sqrt(u+1);this._w=.25/d,this._x=(h-l)*d,this._y=(r-c)*d,this._z=(a-s)*d}else if(i>o&&i>f){const d=2*Math.sqrt(1+i-o-f);this._w=(h-l)/d,this._x=.25*d,this._y=(s+a)/d,this._z=(r+c)/d}else if(o>f){const d=2*Math.sqrt(1+o-i-f);this._w=(r-c)/d,this._x=(s+a)/d,this._y=.25*d,this._z=(l+h)/d}else{const d=2*Math.sqrt(1+f-i-o);this._w=(a-s)/d,this._x=(r+c)/d,this._y=(l+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Kt(this.dot(t),-1,1)))}rotateTowards(t,e){const i=this.angleTo(t);if(i===0)return this;const s=Math.min(1,e/i);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){const i=t._x,s=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,h=e._w;return this._x=i*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-i*c,this._z=r*h+a*c+i*l-s*o,this._w=a*h-i*o-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){let i=t._x,s=t._y,r=t._z,a=t._w,o=this.dot(t);o<0&&(i=-i,s=-s,r=-r,a=-a,o=-o);let l=1-e;if(o<.9995){const c=Math.acos(o),h=Math.sin(c);l=Math.sin(l*c)/h,e=Math.sin(e*c)/h,this._x=this._x*l+i*e,this._y=this._y*l+s*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this._onChangeCallback()}else this._x=this._x*l+i*e,this._y=this._y*l+s*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){const t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class H{static{this.prototype.isVector3=!0}constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Sc.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Sc.setFromAxisAngle(t,e))}applyMatrix3(t){const e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6]*s,this.y=r[1]*e+r[4]*i+r[7]*s,this.z=r[2]*e+r[5]*i+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const e=this.x,i=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*i+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*i+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*i+r[10]*s+r[14])*a,this}applyQuaternion(t){const e=this.x,i=this.y,s=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*s-o*i),h=2*(o*e-r*s),f=2*(r*i-a*e);return this.x=e+l*c+a*f-o*h,this.y=i+l*h+o*c-r*f,this.z=s+l*f+r*h-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*i+r[8]*s,this.y=r[1]*e+r[5]*i+r[9]*s,this.z=r[2]*e+r[6]*i+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Kt(this.x,t.x,e.x),this.y=Kt(this.y,t.y,e.y),this.z=Kt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Kt(this.x,t,e),this.y=Kt(this.y,t,e),this.z=Kt(this.z,t,e),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Kt(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){const i=t.x,s=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=s*l-r*o,this.y=r*a-i*l,this.z=i*o-s*a,this}projectOnVector(t){const e=t.lengthSq();if(e===0)return this.set(0,0,0);const i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Ya.copy(this).projectOnVector(t),this.sub(Ya)}reflect(t){return this.sub(Ya.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const i=this.dot(t)/e;return Math.acos(Kt(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,i=this.y-t.y,s=this.z-t.z;return e*e+i*i+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){const s=Math.sin(e)*t;return this.x=s*Math.sin(i),this.y=Math.cos(e)*t,this.z=s*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){const e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Ya=new H,Sc=new Ti;class zt{static{this.prototype.isMatrix3=!0}constructor(t,e,i,s,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,a,o,l,c)}set(t,e,i,s,r,a,o,l,c){const h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=e,h[4]=r,h[5]=l,h[6]=i,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const i=t.elements,s=e.elements,r=this.elements,a=i[0],o=i[3],l=i[6],c=i[1],h=i[4],f=i[7],u=i[2],d=i[5],_=i[8],M=s[0],m=s[3],p=s[6],v=s[1],E=s[4],T=s[7],w=s[2],b=s[5],g=s[8];return r[0]=a*M+o*v+l*w,r[3]=a*m+o*E+l*b,r[6]=a*p+o*T+l*g,r[1]=c*M+h*v+f*w,r[4]=c*m+h*E+f*b,r[7]=c*p+h*T+f*g,r[2]=u*M+d*v+_*w,r[5]=u*m+d*E+_*b,r[8]=u*p+d*T+_*g,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8];return e*a*h-e*o*c-i*r*h+i*o*l+s*r*c-s*a*l}invert(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],f=h*a-o*c,u=o*l-h*r,d=c*r-a*l,_=e*f+i*u+s*d;if(_===0)return this.set(0,0,0,0,0,0,0,0,0);const M=1/_;return t[0]=f*M,t[1]=(s*c-h*i)*M,t[2]=(o*i-s*a)*M,t[3]=u*M,t[4]=(h*e-s*l)*M,t[5]=(s*r-o*e)*M,t[6]=d*M,t[7]=(i*l-c*e)*M,t[8]=(a*e-i*r)*M,this}transpose(){let t;const e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,s,r,a,o){const l=Math.cos(r),c=Math.sin(r);return this.set(i*l,i*c,-i*(l*a+c*o)+a+t,-s*c,s*l,-s*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return da("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Ka.makeScale(t,e)),this}rotate(t){return da("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Ka.makeRotation(-t)),this}translate(t,e){return da("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Ka.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){const e=this.elements,i=t.elements;for(let s=0;s<9;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){const i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Ka=new zt,Ec=new zt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),yc=new zt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Ad(){const n={enabled:!0,workingColorSpace:Sa,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===jt&&(s.r=ri(s.r),s.g=ri(s.g),s.b=ri(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===jt&&(s.r=Ms(s.r),s.g=Ms(s.g),s.b=Ms(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===_i?Ea:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[Sa]:{primaries:t,whitePoint:i,transfer:Ea,toXYZ:Ec,fromXYZ:yc,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:$e},outputColorSpaceConfig:{drawingBufferColorSpace:$e}},[$e]:{primaries:t,whitePoint:i,transfer:jt,toXYZ:Ec,fromXYZ:yc,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:$e}}}),n}const Yt=Ad();function ri(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function Ms(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}let Qi;class wd{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{Qi===void 0&&(Qi=ya("canvas")),Qi.width=t.width,Qi.height=t.height;const s=Qi.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),i=Qi}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const e=ya("canvas");e.width=t.width,e.height=t.height;const i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);const s=i.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=ri(r[a]/255)*255;return i.putImageData(s,0,0),e}else if(t.data){const e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(ri(e[i]/255)*255):e[i]=ri(e[i]);return{data:e,width:t.width,height:t.height}}else return It("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let Rd=0;class ql{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Rd++}),this.uuid=Mr(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){const e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(Za(s[a].image)):r.push(Za(s[a]))}else r=Za(s);i.url=r}return e||(t.images[this.uuid]=i),i}}function Za(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?wd.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(It("Texture: Unable to serialize Texture."),{})}let Cd=0;const $a=new H;class Ge extends $i{constructor(t=Ge.DEFAULT_IMAGE,e=Ge.DEFAULT_MAPPING,i=Dn,s=Dn,r=Oe,a=xi,o=Yn,l=xn,c=Ge.DEFAULT_ANISOTROPY,h=_i){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Cd++}),this.uuid=Mr(),this.name="",this.source=new ql(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Dt(0,0),this.repeat=new Dt(1,1),this.center=new Dt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new zt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize($a).x}get height(){return this.source.getSize($a).y}get depth(){return this.source.getSize($a).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(const e in t){const i=t[e];if(i===void 0){It(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}const s=this[e];if(s===void 0){It(`Texture.setValues(): property '${e}' does not exist.`);continue}s&&i&&s.isVector2&&i.isVector2||s&&i&&s.isVector3&&i.isVector3||s&&i&&s.isMatrix3&&i.isMatrix3?s.copy(i):this[e]=i}}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Pu)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case zi:t.x=t.x-Math.floor(t.x);break;case Dn:t.x=t.x<0?0:1;break;case Xo:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case zi:t.y=t.y-Math.floor(t.y);break;case Dn:t.y=t.y<0?0:1;break;case Xo:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}Ge.DEFAULT_IMAGE=null;Ge.DEFAULT_MAPPING=Pu;Ge.DEFAULT_ANISOTROPY=1;class ye{static{this.prototype.isVector4=!0}constructor(t=0,e=0,i=0,s=1){this.x=t,this.y=e,this.z=i,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,s){return this.x=t,this.y=e,this.z=i,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const e=this.x,i=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*i+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*i+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*i+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*i+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,s,r;const l=t.elements,c=l[0],h=l[4],f=l[8],u=l[1],d=l[5],_=l[9],M=l[2],m=l[6],p=l[10];if(Math.abs(h-u)<.01&&Math.abs(f-M)<.01&&Math.abs(_-m)<.01){if(Math.abs(h+u)<.1&&Math.abs(f+M)<.1&&Math.abs(_+m)<.1&&Math.abs(c+d+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;const E=(c+1)/2,T=(d+1)/2,w=(p+1)/2,b=(h+u)/4,g=(f+M)/4,y=(_+m)/4;return E>T&&E>w?E<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(E),s=b/i,r=g/i):T>w?T<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(T),i=b/s,r=y/s):w<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(w),i=g/r,s=y/r),this.set(i,s,r,e),this}let v=Math.sqrt((m-_)*(m-_)+(f-M)*(f-M)+(u-h)*(u-h));return Math.abs(v)<.001&&(v=1),this.x=(m-_)/v,this.y=(f-M)/v,this.z=(u-h)/v,this.w=Math.acos((c+d+p-1)/2),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Kt(this.x,t.x,e.x),this.y=Kt(this.y,t.y,e.y),this.z=Kt(this.z,t.z,e.z),this.w=Kt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Kt(this.x,t,e),this.y=Kt(this.y,t,e),this.z=Kt(this.z,t,e),this.w=Kt(this.w,t,e),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Kt(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class Pd extends $i{constructor(t=1,e=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Oe,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},i),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=i.depth,this.scissor=new ye(0,0,t,e),this.scissorTest=!1,this.viewport=new ye(0,0,t,e),this.textures=[];const s=i.count;for(let r=0;r<s;r++)this.textures[r]=new Ge({width:t,height:e,depth:i.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveColorBuffer=i.resolveColorBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.storeMultisampledColorBuffer=i.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=i.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=i.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview,this.useArrayDepthTexture=i.useArrayDepthTexture}_setTextureOptions(t={}){const e={minFilter:Oe,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,i=1){if(this.width!==t||this.height!==e||this.depth!==i){this.width=t,this.height=e,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=i,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,i=t.textures.length;e<i;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;const s=Object.assign({},t.textures[e].image);this.textures[e].source=new ql(s)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){const e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class pn extends Pd{constructor(t=1,e=1,i={}){super(t,e,i),this.isWebGLRenderTarget=!0}}class Hu extends Ge{constructor(t=null,e=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=He,this.minFilter=He,this.wrapR=Dn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class Ld extends Ge{constructor(t=null,e=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=He,this.minFilter=He,this.wrapR=Dn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}}class se{static{this.prototype.isMatrix4=!0}constructor(t,e,i,s,r,a,o,l,c,h,f,u,d,_,M,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,a,o,l,c,h,f,u,d,_,M,m)}set(t,e,i,s,r,a,o,l,c,h,f,u,d,_,M,m){const p=this.elements;return p[0]=t,p[4]=e,p[8]=i,p[12]=s,p[1]=r,p[5]=a,p[9]=o,p[13]=l,p[2]=c,p[6]=h,p[10]=f,p[14]=u,p[3]=d,p[7]=_,p[11]=M,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new se().fromArray(this.elements)}copy(t){const e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){const e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){const e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();const e=this.elements,i=t.elements,s=1/ji.setFromMatrixColumn(t,0).length(),r=1/ji.setFromMatrixColumn(t,1).length(),a=1/ji.setFromMatrixColumn(t,2).length();return e[0]=i[0]*s,e[1]=i[1]*s,e[2]=i[2]*s,e[3]=0,e[4]=i[4]*r,e[5]=i[5]*r,e[6]=i[6]*r,e[7]=0,e[8]=i[8]*a,e[9]=i[9]*a,e[10]=i[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){const e=this.elements,i=t.x,s=t.y,r=t.z,a=Math.cos(i),o=Math.sin(i),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),f=Math.sin(r);if(t.order==="XYZ"){const u=a*h,d=a*f,_=o*h,M=o*f;e[0]=l*h,e[4]=-l*f,e[8]=c,e[1]=d+_*c,e[5]=u-M*c,e[9]=-o*l,e[2]=M-u*c,e[6]=_+d*c,e[10]=a*l}else if(t.order==="YXZ"){const u=l*h,d=l*f,_=c*h,M=c*f;e[0]=u+M*o,e[4]=_*o-d,e[8]=a*c,e[1]=a*f,e[5]=a*h,e[9]=-o,e[2]=d*o-_,e[6]=M+u*o,e[10]=a*l}else if(t.order==="ZXY"){const u=l*h,d=l*f,_=c*h,M=c*f;e[0]=u-M*o,e[4]=-a*f,e[8]=_+d*o,e[1]=d+_*o,e[5]=a*h,e[9]=M-u*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){const u=a*h,d=a*f,_=o*h,M=o*f;e[0]=l*h,e[4]=_*c-d,e[8]=u*c+M,e[1]=l*f,e[5]=M*c+u,e[9]=d*c-_,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){const u=a*l,d=a*c,_=o*l,M=o*c;e[0]=l*h,e[4]=M-u*f,e[8]=_*f+d,e[1]=f,e[5]=a*h,e[9]=-o*h,e[2]=-c*h,e[6]=d*f+_,e[10]=u-M*f}else if(t.order==="XZY"){const u=a*l,d=a*c,_=o*l,M=o*c;e[0]=l*h,e[4]=-f,e[8]=c*h,e[1]=u*f+M,e[5]=a*h,e[9]=d*f-_,e[2]=_*f-d,e[6]=o*h,e[10]=M*f+u}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Id,t,Dd)}lookAt(t,e,i){const s=this.elements;return gn.subVectors(t,e),gn.lengthSq()===0&&(gn.z=1),gn.normalize(),hi.crossVectors(i,gn),hi.lengthSq()===0&&(Math.abs(i.z)===1?gn.x+=1e-4:gn.z+=1e-4,gn.normalize(),hi.crossVectors(i,gn)),hi.normalize(),Ar.crossVectors(gn,hi),s[0]=hi.x,s[4]=Ar.x,s[8]=gn.x,s[1]=hi.y,s[5]=Ar.y,s[9]=gn.y,s[2]=hi.z,s[6]=Ar.z,s[10]=gn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const i=t.elements,s=e.elements,r=this.elements,a=i[0],o=i[4],l=i[8],c=i[12],h=i[1],f=i[5],u=i[9],d=i[13],_=i[2],M=i[6],m=i[10],p=i[14],v=i[3],E=i[7],T=i[11],w=i[15],b=s[0],g=s[4],y=s[8],I=s[12],A=s[1],C=s[5],N=s[9],U=s[13],P=s[2],B=s[6],V=s[10],O=s[14],tt=s[3],X=s[7],j=s[11],et=s[15];return r[0]=a*b+o*A+l*P+c*tt,r[4]=a*g+o*C+l*B+c*X,r[8]=a*y+o*N+l*V+c*j,r[12]=a*I+o*U+l*O+c*et,r[1]=h*b+f*A+u*P+d*tt,r[5]=h*g+f*C+u*B+d*X,r[9]=h*y+f*N+u*V+d*j,r[13]=h*I+f*U+u*O+d*et,r[2]=_*b+M*A+m*P+p*tt,r[6]=_*g+M*C+m*B+p*X,r[10]=_*y+M*N+m*V+p*j,r[14]=_*I+M*U+m*O+p*et,r[3]=v*b+E*A+T*P+w*tt,r[7]=v*g+E*C+T*B+w*X,r[11]=v*y+E*N+T*V+w*j,r[15]=v*I+E*U+T*O+w*et,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){const t=this.elements,e=t[0],i=t[4],s=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],h=t[2],f=t[6],u=t[10],d=t[14],_=t[3],M=t[7],m=t[11],p=t[15],v=l*d-c*u,E=o*d-c*f,T=o*u-l*f,w=a*d-c*h,b=a*u-l*h,g=a*f-o*h;return e*(M*v-m*E+p*T)-i*(_*v-m*w+p*b)+s*(_*E-M*w+p*g)-r*(_*T-M*b+m*g)}determinantAffine(){const t=this.elements,e=t[0],i=t[4],s=t[8],r=t[1],a=t[5],o=t[9],l=t[2],c=t[6],h=t[10];return e*(a*h-o*c)-i*(r*h-o*l)+s*(r*c-a*l)}transpose(){const t=this.elements;let e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){const s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=i),this}invert(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],f=t[9],u=t[10],d=t[11],_=t[12],M=t[13],m=t[14],p=t[15],v=e*o-i*a,E=e*l-s*a,T=e*c-r*a,w=i*l-s*o,b=i*c-r*o,g=s*c-r*l,y=h*M-f*_,I=h*m-u*_,A=h*p-d*_,C=f*m-u*M,N=f*p-d*M,U=u*p-d*m,P=v*U-E*N+T*C+w*A-b*I+g*y;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const B=1/P;return t[0]=(o*U-l*N+c*C)*B,t[1]=(s*N-i*U-r*C)*B,t[2]=(M*g-m*b+p*w)*B,t[3]=(u*b-f*g-d*w)*B,t[4]=(l*A-a*U-c*I)*B,t[5]=(e*U-s*A+r*I)*B,t[6]=(m*T-_*g-p*E)*B,t[7]=(h*g-u*T+d*E)*B,t[8]=(a*N-o*A+c*y)*B,t[9]=(i*A-e*N-r*y)*B,t[10]=(_*b-M*T+p*v)*B,t[11]=(f*T-h*b-d*v)*B,t[12]=(o*I-a*C-l*y)*B,t[13]=(e*C-i*I+s*y)*B,t[14]=(M*E-_*w-m*v)*B,t[15]=(h*w-f*E+u*v)*B,this}scale(t){const e=this.elements,i=t.x,s=t.y,r=t.z;return e[0]*=i,e[4]*=s,e[8]*=r,e[1]*=i,e[5]*=s,e[9]*=r,e[2]*=i,e[6]*=s,e[10]*=r,e[3]*=i,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,s))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){const e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){const i=Math.cos(e),s=Math.sin(e),r=1-i,a=t.x,o=t.y,l=t.z,c=r*a,h=r*o;return this.set(c*a+i,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+i,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,s,r,a){return this.set(1,i,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,i){const s=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,h=a+a,f=o+o,u=r*c,d=r*h,_=r*f,M=a*h,m=a*f,p=o*f,v=l*c,E=l*h,T=l*f,w=i.x,b=i.y,g=i.z;return s[0]=(1-(M+p))*w,s[1]=(d+T)*w,s[2]=(_-E)*w,s[3]=0,s[4]=(d-T)*b,s[5]=(1-(u+p))*b,s[6]=(m+v)*b,s[7]=0,s[8]=(_+E)*g,s[9]=(m-v)*g,s[10]=(1-(u+M))*g,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,i){const s=this.elements;t.x=s[12],t.y=s[13],t.z=s[14];const r=this.determinantAffine();if(r===0)return i.set(1,1,1),e.identity(),this;let a=ji.set(s[0],s[1],s[2]).length();const o=ji.set(s[4],s[5],s[6]).length(),l=ji.set(s[8],s[9],s[10]).length();r<0&&(a=-a),wn.copy(this);const c=1/a,h=1/o,f=1/l;return wn.elements[0]*=c,wn.elements[1]*=c,wn.elements[2]*=c,wn.elements[4]*=h,wn.elements[5]*=h,wn.elements[6]*=h,wn.elements[8]*=f,wn.elements[9]*=f,wn.elements[10]*=f,e.setFromRotationMatrix(wn),i.x=a,i.y=o,i.z=l,this}makePerspective(t,e,i,s,r,a,o=Un,l=!1){const c=this.elements,h=2*r/(e-t),f=2*r/(i-s),u=(e+t)/(e-t),d=(i+s)/(i-s);let _,M;if(l)_=r/(a-r),M=a*r/(a-r);else if(o===Un)_=-(a+r)/(a-r),M=-2*a*r/(a-r);else if(o===pr)_=-a/(a-r),M=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=u,c[12]=0,c[1]=0,c[5]=f,c[9]=d,c[13]=0,c[2]=0,c[6]=0,c[10]=_,c[14]=M,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,i,s,r,a,o=Un,l=!1){const c=this.elements,h=2/(e-t),f=2/(i-s),u=-(e+t)/(e-t),d=-(i+s)/(i-s);let _,M;if(l)_=1/(a-r),M=a/(a-r);else if(o===Un)_=-2/(a-r),M=-(a+r)/(a-r);else if(o===pr)_=-1/(a-r),M=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=0,c[12]=u,c[1]=0,c[5]=f,c[9]=0,c[13]=d,c[2]=0,c[6]=0,c[10]=_,c[14]=M,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const e=this.elements,i=t.elements;for(let s=0;s<16;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){const i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}}const ji=new H,wn=new se,Id=new H(0,0,0),Dd=new H(1,1,1),hi=new H,Ar=new H,gn=new H,Tc=new se,bc=new Ti;class oi{constructor(t=0,e=0,i=0,s=oi.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,s=this._order){return this._x=t,this._y=e,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){const s=t.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],f=s[2],u=s[6],d=s[10];switch(e){case"XYZ":this._y=Math.asin(Kt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(u,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Kt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(Kt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-f,d),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Kt(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(u,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(Kt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-Kt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(u,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:It("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return Tc.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Tc,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return bc.setFromEuler(this),this.setFromQuaternion(bc,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}oi.DEFAULT_ORDER="XYZ";class Gu{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let Nd=0;const Ac=new H,ts=new Ti,$n=new se,wr=new H,Fs=new H,Ud=new H,Fd=new Ti,wc=new H(1,0,0),Rc=new H(0,1,0),Cc=new H(0,0,1),Pc={type:"added"},Od={type:"removed"},es={type:"childadded",child:null},Ja={type:"childremoved",child:null};class Ve extends $i{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Nd++}),this.uuid=Mr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Ve.DEFAULT_UP.clone();const t=new H,e=new oi,i=new Ti,s=new H(1,1,1);function r(){i.setFromEuler(e,!1)}function a(){e.setFromQuaternion(i,void 0,!1)}e._onChange(r),i._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new se},normalMatrix:{value:new zt}}),this.matrix=new se,this.matrixWorld=new se,this.matrixAutoUpdate=Ve.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Ve.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Gu,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return ts.setFromAxisAngle(t,e),this.quaternion.multiply(ts),this}rotateOnWorldAxis(t,e){return ts.setFromAxisAngle(t,e),this.quaternion.premultiply(ts),this}rotateX(t){return this.rotateOnAxis(wc,t)}rotateY(t){return this.rotateOnAxis(Rc,t)}rotateZ(t){return this.rotateOnAxis(Cc,t)}translateOnAxis(t,e){return Ac.copy(t).applyQuaternion(this.quaternion),this.position.add(Ac.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(wc,t)}translateY(t){return this.translateOnAxis(Rc,t)}translateZ(t){return this.translateOnAxis(Cc,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4($n.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?wr.copy(t):wr.set(t,e,i);const s=this.parent;this.updateWorldMatrix(!0,!1),Fs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?$n.lookAt(Fs,wr,this.up):$n.lookAt(wr,Fs,this.up),this.quaternion.setFromRotationMatrix($n),s&&($n.extractRotation(s.matrixWorld),ts.setFromRotationMatrix($n),this.quaternion.premultiply(ts.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Qt("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Pc),es.child=t,this.dispatchEvent(es),es.child=null):Qt("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Od),Ja.child=t,this.dispatchEvent(Ja),Ja.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),$n.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),$n.multiply(t.parent.matrixWorld)),t.applyMatrix4($n),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Pc),es.child=t,this.dispatchEvent(es),es.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,s=this.children.length;i<s;i++){const a=this.children[i].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);const s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Fs,t,Ud),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Fs,Fd,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverseVisible(t)}traverseAncestors(t){const e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);const t=this.pivot;if(t!==null){const e=t.x,i=t.y,s=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*i-r[8]*s,r[13]+=i-r[1]*e-r[5]*i-r[9]*s,r[14]+=s-r[2]*e-r[6]*i-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){const s=this.parent;if(t===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){const r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,i)}}toJSON(t){const e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const f=l[c];r(t.shapes,f)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){const l=this.animations[o];s.animations.push(r(t.animations,l))}}if(e){const o=a(t.geometries),l=a(t.materials),c=a(t.textures),h=a(t.images),f=a(t.shapes),u=a(t.skeletons),d=a(t.animations),_=a(t.nodes);o.length>0&&(i.geometries=o),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),h.length>0&&(i.images=h),f.length>0&&(i.shapes=f),u.length>0&&(i.skeletons=u),d.length>0&&(i.animations=d),_.length>0&&(i.nodes=_)}return i.object=s,i;function a(o){const l=[];for(const c in o){const h=o[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){const s=t.children[i];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}Ve.DEFAULT_UP=new H(0,1,0);Ve.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ve.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class fn extends Ve{constructor(){super(),this.isGroup=!0,this.type="Group"}}const Bd={type:"move"};class Qa{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new fn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new fn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new H,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new H),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new fn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new H,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new H,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const e=this._hand;if(e)for(const i of t.hand.values())this._getHandJoint(e,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,i){let s=null,r=null,a=null;const o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(const M of t.hand.values()){const m=e.getJointPose(M,i),p=this._getHandJoint(c,M);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}const h=c.joints["index-finger-tip"],f=c.joints["thumb-tip"],u=h.position.distanceTo(f.position),d=.02,_=.005;c.inputState.pinching&&u>d+_?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&u<=d-_&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,i),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:t,target:this})));o!==null&&(s=e.getPose(t.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Bd)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){const i=new fn;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[e.jointName]=i,t.add(i)}return t.joints[e.jointName]}}const Vu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ui={h:0,s:0,l:0},Rr={h:0,s:0,l:0};function ja(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}class Lt{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){const s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=$e){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Yt.colorSpaceToWorking(this,e),this}setRGB(t,e,i,s=Yt.workingColorSpace){return this.r=t,this.g=e,this.b=i,Yt.colorSpaceToWorking(this,s),this}setHSL(t,e,i,s=Yt.workingColorSpace){if(t=Ed(t,1),e=Kt(e,0,1),i=Kt(i,0,1),e===0)this.r=this.g=this.b=i;else{const r=i<=.5?i*(1+e):i+e-i*e,a=2*i-r;this.r=ja(a,r,t+1/3),this.g=ja(a,r,t),this.b=ja(a,r,t-1/3)}return Yt.colorSpaceToWorking(this,s),this}setStyle(t,e=$e){function i(r){r!==void 0&&parseFloat(r)<1&&It("Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:It("Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);It("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=$e){const i=Vu[t.toLowerCase()];return i!==void 0?this.setHex(i,e):It("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ri(t.r),this.g=ri(t.g),this.b=ri(t.b),this}copyLinearToSRGB(t){return this.r=Ms(t.r),this.g=Ms(t.g),this.b=Ms(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=$e){return Yt.workingToColorSpace(Ye.copy(this),t),Math.round(Kt(Ye.r*255,0,255))*65536+Math.round(Kt(Ye.g*255,0,255))*256+Math.round(Kt(Ye.b*255,0,255))}getHexString(t=$e){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Yt.workingColorSpace){Yt.workingToColorSpace(Ye.copy(this),e);const i=Ye.r,s=Ye.g,r=Ye.b,a=Math.max(i,s,r),o=Math.min(i,s,r);let l,c;const h=(o+a)/2;if(o===a)l=0,c=0;else{const f=a-o;switch(c=h<=.5?f/(a+o):f/(2-a-o),a){case i:l=(s-r)/f+(s<r?6:0);break;case s:l=(r-i)/f+2;break;case r:l=(i-s)/f+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=Yt.workingColorSpace){return Yt.workingToColorSpace(Ye.copy(this),e),t.r=Ye.r,t.g=Ye.g,t.b=Ye.b,t}getStyle(t=$e){Yt.workingToColorSpace(Ye.copy(this),t);const e=Ye.r,i=Ye.g,s=Ye.b;return t!==$e?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(t,e,i){return this.getHSL(ui),this.setHSL(ui.h+t,ui.s+e,ui.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(ui),t.getHSL(Rr);const i=qa(ui.h,Rr.h,e),s=qa(ui.s,Rr.s,e),r=qa(ui.l,Rr.l,e);return this.setHSL(i,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const e=this.r,i=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*i+r[6]*s,this.g=r[1]*e+r[4]*i+r[7]*s,this.b=r[2]*e+r[5]*i+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Ye=new Lt;Lt.NAMES=Vu;class Yl{constructor(t,e=25e-5){this.isFogExp2=!0,this.name="",this.color=new Lt(t),this.density=e}clone(){return new Yl(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}}class Wu extends Ve{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new oi,this.environmentIntensity=1,this.environmentRotation=new oi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}}const Rn=new H,Jn=new H,to=new H,Qn=new H,ns=new H,is=new H,Lc=new H,eo=new H,no=new H,io=new H,so=new ye,ro=new ye,ao=new ye;class In{constructor(t=new H,e=new H,i=new H){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,s){s.subVectors(i,e),Rn.subVectors(t,e),s.cross(Rn);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,i,s,r){Rn.subVectors(s,e),Jn.subVectors(i,e),to.subVectors(t,e);const a=Rn.dot(Rn),o=Rn.dot(Jn),l=Rn.dot(to),c=Jn.dot(Jn),h=Jn.dot(to),f=a*c-o*o;if(f===0)return r.set(0,0,0),null;const u=1/f,d=(c*l-o*h)*u,_=(a*h-o*l)*u;return r.set(1-d-_,_,d)}static containsPoint(t,e,i,s){return this.getBarycoord(t,e,i,s,Qn)===null?!1:Qn.x>=0&&Qn.y>=0&&Qn.x+Qn.y<=1}static getInterpolation(t,e,i,s,r,a,o,l){return this.getBarycoord(t,e,i,s,Qn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Qn.x),l.addScaledVector(a,Qn.y),l.addScaledVector(o,Qn.z),l)}static getInterpolatedAttribute(t,e,i,s,r,a){return so.setScalar(0),ro.setScalar(0),ao.setScalar(0),so.fromBufferAttribute(t,e),ro.fromBufferAttribute(t,i),ao.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(so,r.x),a.addScaledVector(ro,r.y),a.addScaledVector(ao,r.z),a}static isFrontFacing(t,e,i,s){return Rn.subVectors(i,e),Jn.subVectors(t,e),Rn.cross(Jn).dot(s)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,s){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,i,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Rn.subVectors(this.c,this.b),Jn.subVectors(this.a,this.b),Rn.cross(Jn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return In.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return In.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,s,r){return In.getInterpolation(t,this.a,this.b,this.c,e,i,s,r)}containsPoint(t){return In.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return In.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){const i=this.a,s=this.b,r=this.c;let a,o;ns.subVectors(s,i),is.subVectors(r,i),eo.subVectors(t,i);const l=ns.dot(eo),c=is.dot(eo);if(l<=0&&c<=0)return e.copy(i);no.subVectors(t,s);const h=ns.dot(no),f=is.dot(no);if(h>=0&&f<=h)return e.copy(s);const u=l*f-h*c;if(u<=0&&l>=0&&h<=0&&l-h>0)return a=l/(l-h),e.copy(i).addScaledVector(ns,a);io.subVectors(t,r);const d=ns.dot(io),_=is.dot(io);if(_>=0&&d<=_)return e.copy(r);const M=d*c-l*_;if(M<=0&&c>=0&&_<=0)return o=c/(c-_),e.copy(i).addScaledVector(is,o);const m=h*_-d*f;if(m<=0&&f-h>=0&&d-_>=0)return Lc.subVectors(r,s),o=(f-h)/(f-h+(d-_)),e.copy(s).addScaledVector(Lc,o);const p=1/(m+M+u);return a=M*p,o=u*p,e.copy(i).addScaledVector(ns,a).addScaledVector(is,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}class bi{constructor(t=new H(1/0,1/0,1/0),e=new H(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(Cn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(Cn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){const i=Cn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);const i=t.geometry;if(i!==void 0){const r=i.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,Cn):Cn.fromBufferAttribute(r,a),Cn.applyMatrix4(t.matrixWorld),this.expandByPoint(Cn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Cr.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Cr.copy(i.boundingBox)),Cr.applyMatrix4(t.matrixWorld),this.union(Cr)}const s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Cn),Cn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Os),Pr.subVectors(this.max,Os),ss.subVectors(t.a,Os),rs.subVectors(t.b,Os),as.subVectors(t.c,Os),fi.subVectors(rs,ss),di.subVectors(as,rs),Pi.subVectors(ss,as);let e=[0,-fi.z,fi.y,0,-di.z,di.y,0,-Pi.z,Pi.y,fi.z,0,-fi.x,di.z,0,-di.x,Pi.z,0,-Pi.x,-fi.y,fi.x,0,-di.y,di.x,0,-Pi.y,Pi.x,0];return!oo(e,ss,rs,as,Pr)||(e=[1,0,0,0,1,0,0,0,1],!oo(e,ss,rs,as,Pr))?!1:(Lr.crossVectors(fi,di),e=[Lr.x,Lr.y,Lr.z],oo(e,ss,rs,as,Pr))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Cn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Cn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(jn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),jn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),jn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),jn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),jn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),jn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),jn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),jn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(jn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}}const jn=[new H,new H,new H,new H,new H,new H,new H,new H],Cn=new H,Cr=new bi,ss=new H,rs=new H,as=new H,fi=new H,di=new H,Pi=new H,Os=new H,Pr=new H,Lr=new H,Li=new H;function oo(n,t,e,i,s){for(let r=0,a=n.length-3;r<=a;r+=3){Li.fromArray(n,r);const o=s.x*Math.abs(Li.x)+s.y*Math.abs(Li.y)+s.z*Math.abs(Li.z),l=t.dot(Li),c=e.dot(Li),h=i.dot(Li);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}const Ae=new H,Ir=new Dt;let kd=0;class ai extends $i{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:kd++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=_d,this.updateRanges=[],this.gpuType=Nn,this.version=0,this._normalizationScale=t!==void 0?Xl(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[i+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)Ir.fromBufferAttribute(this,e),Ir.applyMatrix3(t),this.setXY(e,Ir.x,Ir.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)Ae.fromBufferAttribute(this,e),Ae.applyMatrix3(t),this.setXYZ(e,Ae.x,Ae.y,Ae.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)Ae.fromBufferAttribute(this,e),Ae.applyMatrix4(t),this.setXYZ(e,Ae.x,Ae.y,Ae.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)Ae.fromBufferAttribute(this,e),Ae.applyNormalMatrix(t),this.setXYZ(e,Ae.x,Ae.y,Ae.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)Ae.fromBufferAttribute(this,e),Ae.transformDirection(t),this.setXYZ(e,Ae.x,Ae.y,Ae.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),s=this._normalize(s),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){const e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Td(t,this.array)}_normalize(t){const e=this._normalizationScale;return e!==void 0?Math.round(t*e):bd(t,this.array)}}class Xu extends ai{constructor(t,e,i){super(new Uint16Array(t),e,i)}}class qu extends ai{constructor(t,e,i){super(new Uint32Array(t),e,i)}}class Me extends ai{constructor(t,e,i){super(new Float32Array(t),e,i)}}const zd=new bi,Bs=new H,lo=new H;class Ji{constructor(t=new H,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){const i=this.center;e!==void 0?i.copy(e):zd.setFromPoints(t).getCenter(i);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,i.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){const i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Bs.subVectors(t,this.center);const e=Bs.lengthSq();if(e>this.radius*this.radius){const i=Math.sqrt(e),s=(i-this.radius)*.5;this.center.addScaledVector(Bs,s/i),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(lo.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Bs.copy(t.center).add(lo)),this.expandByPoint(Bs.copy(t.center).sub(lo))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}}let Hd=0;const Tn=new se,co=new Ve,os=new H,_n=new bi,ks=new bi,Fe=new H;class mn extends $i{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Hd++}),this.uuid=Mr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(vd(t)?qu:Xu)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){const e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const r=new zt().getNormalMatrix(t);i.applyNormalMatrix(r),i.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Tn.makeRotationFromQuaternion(t),this.applyMatrix4(Tn),this}rotateX(t){return Tn.makeRotationX(t),this.applyMatrix4(Tn),this}rotateY(t){return Tn.makeRotationY(t),this.applyMatrix4(Tn),this}rotateZ(t){return Tn.makeRotationZ(t),this.applyMatrix4(Tn),this}translate(t,e,i){return Tn.makeTranslation(t,e,i),this.applyMatrix4(Tn),this}scale(t,e,i){return Tn.makeScale(t,e,i),this.applyMatrix4(Tn),this}lookAt(t){return co.lookAt(t),co.updateMatrix(),this.applyMatrix4(co.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(os).negate(),this.translate(os.x,os.y,os.z),this}setFromPoints(t){const e=this.getAttribute("position");if(e===void 0){const i=[];for(let s=0,r=t.length;s<r;s++){const a=t[s];i.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Me(i,3))}else{const i=Math.min(t.length,e.count);for(let s=0;s<i;s++){const r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&It("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new bi);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Qt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new H(-1/0,-1/0,-1/0),new H(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,s=e.length;i<s;i++){const r=e[i];_n.setFromBufferAttribute(r),this.morphTargetsRelative?(Fe.addVectors(this.boundingBox.min,_n.min),this.boundingBox.expandByPoint(Fe),Fe.addVectors(this.boundingBox.max,_n.max),this.boundingBox.expandByPoint(Fe)):(this.boundingBox.expandByPoint(_n.min),this.boundingBox.expandByPoint(_n.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Qt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ji);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Qt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new H,1/0);return}if(t){const i=this.boundingSphere.center;if(_n.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){const o=e[r];ks.setFromBufferAttribute(o),this.morphTargetsRelative?(Fe.addVectors(_n.min,ks.min),_n.expandByPoint(Fe),Fe.addVectors(_n.max,ks.max),_n.expandByPoint(Fe)):(_n.expandByPoint(ks.min),_n.expandByPoint(ks.max))}_n.getCenter(i);let s=0;for(let r=0,a=t.count;r<a;r++)Fe.fromBufferAttribute(t,r),s=Math.max(s,i.distanceToSquared(Fe));if(e)for(let r=0,a=e.length;r<a;r++){const o=e[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Fe.fromBufferAttribute(o,c),l&&(os.fromBufferAttribute(t,c),Fe.add(os)),s=Math.max(s,i.distanceToSquared(Fe))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Qt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Qt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=e.position,s=e.normal,r=e.uv;let a=this.getAttribute("tangent");(a===void 0||a.count!==i.count)&&(a=new ai(new Float32Array(4*i.count),4),this.setAttribute("tangent",a));const o=[],l=[],c=new Uint8Array(i.count);for(let I=0;I<i.count;I++)o[I]=new H,l[I]=new H;const h=new H,f=new H,u=new H,d=new Dt,_=new Dt,M=new Dt,m=new H,p=new H;function v(I,A,C){c[I]=c[A]=c[C]=1,h.fromBufferAttribute(i,I),f.fromBufferAttribute(i,A),u.fromBufferAttribute(i,C),d.fromBufferAttribute(r,I),_.fromBufferAttribute(r,A),M.fromBufferAttribute(r,C),f.sub(h),u.sub(h),_.sub(d),M.sub(d);const N=1/(_.x*M.y-M.x*_.y);isFinite(N)&&(m.copy(f).multiplyScalar(M.y).addScaledVector(u,-_.y).multiplyScalar(N),p.copy(u).multiplyScalar(_.x).addScaledVector(f,-M.x).multiplyScalar(N),o[I].add(m),o[A].add(m),o[C].add(m),l[I].add(p),l[A].add(p),l[C].add(p))}let E=this.groups;E.length===0&&(E=[{start:0,count:t.count}]);for(let I=0,A=E.length;I<A;++I){const C=E[I],N=C.start,U=C.count;for(let P=N,B=N+U;P<B;P+=3)v(t.getX(P+0),t.getX(P+1),t.getX(P+2))}const T=new H,w=new H,b=new H,g=new H;function y(I){b.fromBufferAttribute(s,I),g.copy(b);const A=o[I];T.copy(A),T.sub(b.multiplyScalar(b.dot(A))).normalize(),w.crossVectors(g,A);const N=w.dot(l[I])<0?-1:1;a.setXYZW(I,T.x,T.y,T.z,N)}for(let I=0,A=i.count;I<A;++I)c[I]&&y(I);this._transformed=!0}computeVertexNormals(){const t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new ai(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let u=0,d=i.count;u<d;u++)i.setXYZ(u,0,0,0);const s=new H,r=new H,a=new H,o=new H,l=new H,c=new H,h=new H,f=new H;if(t)for(let u=0,d=t.count;u<d;u+=3){const _=t.getX(u+0),M=t.getX(u+1),m=t.getX(u+2);s.fromBufferAttribute(e,_),r.fromBufferAttribute(e,M),a.fromBufferAttribute(e,m),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),o.fromBufferAttribute(i,_),l.fromBufferAttribute(i,M),c.fromBufferAttribute(i,m),o.add(h),l.add(h),c.add(h),i.setXYZ(_,o.x,o.y,o.z),i.setXYZ(M,l.x,l.y,l.z),i.setXYZ(m,c.x,c.y,c.z)}else for(let u=0,d=e.count;u<d;u+=3)s.fromBufferAttribute(e,u+0),r.fromBufferAttribute(e,u+1),a.fromBufferAttribute(e,u+2),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),i.setXYZ(u+0,h.x,h.y,h.z),i.setXYZ(u+1,h.x,h.y,h.z),i.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Fe.fromBufferAttribute(t,e),Fe.normalize(),t.setXYZ(e,Fe.x,Fe.y,Fe.z)}toNonIndexed(){function t(o,l){const c=o.array,h=o.itemSize,f=o.normalized,u=new c.constructor(l.length*h);let d=0,_=0;for(let M=0,m=l.length;M<m;M++){o.isInterleavedBufferAttribute?d=l[M]*o.data.stride+o.offset:d=l[M]*h;for(let p=0;p<h;p++)u[_++]=c[d++]}return new ai(u,h,f)}if(this.index===null)return It("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const e=new mn,i=this.index.array,s=this.attributes;for(const o in s){const l=s[o],c=t(l,i);e.setAttribute(o,c)}const r=this.morphAttributes;for(const o in r){const l=[],c=r[o];for(let h=0,f=c.length;h<f;h++){const u=c[h],d=t(u,i);l.push(d)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,l=a.length;o<l;o++){const c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){const t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};const e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});const i=this.attributes;for(const l in i){const c=i[l];t.data.attributes[l]=c.toJSON(t.data)}const s={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let f=0,u=c.length;f<u;f++){const d=c[f];h.push(d.toJSON(t.data))}h.length>0&&(s[l]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const e={};this.name=t.name;const i=t.index;i!==null&&this.setIndex(i.clone());const s=t.attributes;for(const c in s){const h=s[c];this.setAttribute(c,h.clone(e))}const r=t.morphAttributes;for(const c in r){const h=[],f=r[c];for(let u=0,d=f.length;u<d;u++)h.push(f[u].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;const a=t.groups;for(let c=0,h=a.length;c<h;c++){const f=a[c];this.addGroup(f.start,f.count,f.materialIndex)}const o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());const l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}const ho=new H,Gd=new H,Vd=new zt;class gi{constructor(t=new H(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,i,s){return this.normal.set(t,e,i),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,i){const s=ho.subVectors(i,e).cross(Gd.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,i=!0){const s=t.delta(ho),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;const a=-(t.start.dot(this.normal)+this.constant)/r;return i===!0&&(a<0||a>1)?null:e.copy(t.start).addScaledVector(s,a)}intersectsLine(t){const e=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return e<0&&i>0||i<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){const i=e||Vd.getNormalMatrix(t),s=this.coplanarPoint(ho).applyMatrix4(t),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}}let Wd=0;class Sr extends $i{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Wd++}),this.uuid=Mr(),this.name="",this.type="Material",this.blending=cr,this.side=qi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=wu,this.blendDst=Ru,this.blendEquation=xs,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Lt(0,0,0),this.blendAlpha=0,this.depthFunc=ur,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=ud,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Wa,this.stencilZFail=Wa,this.stencilZPass=Wa,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const e in t){const i=t[e];if(i===void 0){It(`Material: parameter '${e}' has value of undefined.`);continue}const s=this[e];if(s===void 0){It(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector2&&i&&i.isVector2||s&&s.isEuler&&i&&i.isEuler||s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[e]=i}}toJSON(t){const e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});const i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,i.blending=this.blending,i.side=this.side,i.shadowSide=this.shadowSide,i.vertexColors=this.vertexColors,i.opacity=this.opacity,i.transparent=this.transparent,i.blendSrc=this.blendSrc,i.blendDst=this.blendDst,i.blendEquation=this.blendEquation,i.blendSrcAlpha=this.blendSrcAlpha,i.blendDstAlpha=this.blendDstAlpha,i.blendEquationAlpha=this.blendEquationAlpha,i.blendColor=this.blendColor.getHex(),i.blendAlpha=this.blendAlpha,i.depthFunc=this.depthFunc,i.depthTest=this.depthTest,i.depthWrite=this.depthWrite,i.colorWrite=this.colorWrite,i.clipIntersection=this.clipIntersection,i.clipShadows=this.clipShadows,i.stencilWriteMask=this.stencilWriteMask,i.stencilFunc=this.stencilFunc,i.stencilRef=this.stencilRef,i.stencilFuncMask=this.stencilFuncMask,i.stencilFail=this.stencilFail,i.stencilZFail=this.stencilZFail,i.stencilZPass=this.stencilZPass,i.stencilWrite=this.stencilWrite,i.polygonOffset=this.polygonOffset,i.polygonOffsetFactor=this.polygonOffsetFactor,i.polygonOffsetUnits=this.polygonOffsetUnits,i.dithering=this.dithering,i.alphaTest=this.alphaTest,i.alphaHash=this.alphaHash,i.alphaToCoverage=this.alphaToCoverage,i.premultipliedAlpha=this.premultipliedAlpha,i.forceSinglePass=this.forceSinglePass,i.allowOverride=this.allowOverride,i.visible=this.visible,i.toneMapped=this.toneMapped,i.name=this.name,this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(i.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(i.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(i.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(i.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(i.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(i.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(i.rotation=this.rotation),this.depthPacking!==void 0&&(i.depthPacking=this.depthPacking),this.linewidth!==void 0&&(i.linewidth=this.linewidth),this.linecap!==void 0&&(i.linecap=this.linecap),this.linejoin!==void 0&&(i.linejoin=this.linejoin),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.wireframe!==void 0&&(i.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(i.flatShading=this.flatShading),this.fog!==void 0&&(i.fog=this.fog),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){const a=[];for(const o in r){const l=r[o];delete l.metadata,a.push(l)}return a}if(e){const r=s(t.textures),a=s(t.images);r.length>0&&(i.textures=r),a.length>0&&(i.images=a)}return i}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Lt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(i=>new gi().fromJSON(i))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let i=t.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new Dt().fromArray(i)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Dt().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const e=t.clippingPlanes;let i=null;if(e!==null){const s=e.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=e[r].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}}const ti=new H,uo=new H,Dr=new H,Nr=new H;class Xd{constructor(t=new H,e=new H(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,ti)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);const i=e.dot(this.direction);return i<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const e=ti.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(ti.copy(this.origin).addScaledVector(this.direction,e),ti.distanceToSquared(t))}distanceSqToSegment(t,e,i,s){uo.copy(t).add(e).multiplyScalar(.5),Dr.copy(e).sub(t).normalize(),Nr.copy(this.origin).sub(uo);const r=t.distanceTo(e)*.5,a=-this.direction.dot(Dr),o=Nr.dot(this.direction),l=-Nr.dot(Dr),c=Nr.lengthSq(),h=Math.abs(1-a*a);let f,u,d,_;if(h>0)if(f=a*l-o,u=a*o-l,_=r*h,f>=0)if(u>=-_)if(u<=_){const M=1/h;f*=M,u*=M,d=f*(f+a*u+2*o)+u*(a*f+u+2*l)+c}else u=r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*l)+c;else u=-r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*l)+c;else u<=-_?(f=Math.max(0,-(-a*r+o)),u=f>0?-r:Math.min(Math.max(-r,-l),r),d=-f*f+u*(u+2*l)+c):u<=_?(f=0,u=Math.min(Math.max(-r,-l),r),d=u*(u+2*l)+c):(f=Math.max(0,-(a*r+o)),u=f>0?r:Math.min(Math.max(-r,-l),r),d=-f*f+u*(u+2*l)+c);else u=a>0?-r:r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,f),s&&s.copy(uo).addScaledVector(Dr,u),d}intersectSphere(t,e){if(t.radius<0)return null;ti.subVectors(t.center,this.origin);const i=ti.dot(this.direction),s=ti.dot(ti)-i*i,r=t.radius*t.radius;if(s>r)return null;const a=Math.sqrt(r-s),o=i-a,l=i+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(t.normal)+t.constant)/e;return i>=0?i:null}intersectPlane(t,e){const i=this.distanceToPlane(t);return i===null?null:this.at(i,e)}intersectsPlane(t){const e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let i,s,r,a,o,l;const c=1/this.direction.x,h=1/this.direction.y,f=1/this.direction.z,u=this.origin;return c>=0?(i=(t.min.x-u.x)*c,s=(t.max.x-u.x)*c):(i=(t.max.x-u.x)*c,s=(t.min.x-u.x)*c),h>=0?(r=(t.min.y-u.y)*h,a=(t.max.y-u.y)*h):(r=(t.max.y-u.y)*h,a=(t.min.y-u.y)*h),i>a||r>s||((r>i||isNaN(i))&&(i=r),(a<s||isNaN(s))&&(s=a),f>=0?(o=(t.min.z-u.z)*f,l=(t.max.z-u.z)*f):(o=(t.max.z-u.z)*f,l=(t.min.z-u.z)*f),i>l||o>s)||((o>i||i!==i)&&(i=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(i>=0?i:s,e)}intersectsBox(t){return this.intersectBox(t,ti)!==null}intersectTriangle(t,e,i,s,r){const a=this.origin,o=this.direction,l=o.x,c=o.y,h=o.z,f=t.x-a.x,u=t.y-a.y,d=t.z-a.z,_=e.x-a.x,M=e.y-a.y,m=e.z-a.z,p=i.x-a.x,v=i.y-a.y,E=i.z-a.z,T=Math.abs(l),w=Math.abs(c),b=Math.abs(h);let g,y,I,A,C,N,U,P,B,V,O,tt;if(T>=w&&T>=b?(I=l,N=f,B=_,tt=p,l>=0?(g=c,y=h,A=u,C=d,U=M,P=m,V=v,O=E):(g=h,y=c,A=d,C=u,U=m,P=M,V=E,O=v)):w>=b?(I=c,N=u,B=M,tt=v,c>=0?(g=h,y=l,A=d,C=f,U=m,P=_,V=E,O=p):(g=l,y=h,A=f,C=d,U=_,P=m,V=p,O=E)):(I=h,N=d,B=m,tt=E,h>=0?(g=l,y=c,A=f,C=u,U=_,P=M,V=p,O=v):(g=c,y=l,A=u,C=f,U=M,P=_,V=v,O=p)),I===0)return null;const X=g/I,j=y/I,et=1/I,yt=A-X*N,Ft=C-j*N,$=U-X*B,gt=P-j*B,Mt=V-X*tt,Rt=O-j*tt,_t=Mt*gt-Rt*$,Bt=yt*Rt-Ft*Mt,Te=$*Ft-gt*yt;if(s){if(_t<0||Bt<0||Te<0)return null}else if((_t<0||Bt<0||Te<0)&&(_t>0||Bt>0||Te>0))return null;const Pt=_t+Bt+Te;if(Pt===0)return null;const ee=et*(_t*N+Bt*B+Te*tt);return(Pt>0?ee<0:ee>0)?null:this.at(ee/Pt,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Yu extends Sr{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new oi,this.combine=Cu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Ic=new se,Ii=new Xd,Ur=new Ji,Dc=new H,Fr=new H,Or=new H,Br=new H,fo=new H,kr=new H,Nc=new H,zr=new H;class Je extends Ve{constructor(t=new mn,e=new Yu){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){const s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){const i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,a=i.morphTargetsRelative;e.fromBufferAttribute(s,t);const o=this.morphTargetInfluences;if(r&&o){kr.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=o[l],f=r[l];h!==0&&(fo.fromBufferAttribute(f,t),a?kr.addScaledVector(fo,h):kr.addScaledVector(fo.sub(e),h))}e.add(kr)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){const i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Ur.copy(i.boundingSphere),Ur.applyMatrix4(r),Ii.copy(t.ray).recast(t.near),!(Ur.containsPoint(Ii.origin)===!1&&(Ii.intersectSphere(Ur,Dc)===null||Ii.origin.distanceToSquared(Dc)>(t.far-t.near)**2))&&(Ic.copy(r).invert(),Ii.copy(t.ray).applyMatrix4(Ic),!(i.boundingBox!==null&&Ii.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,e,Ii)))}_computeIntersections(t,e,i){let s;const r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,f=r.attributes.normal,u=r.groups,d=r.drawRange;if(o!==null)if(Array.isArray(a))for(let _=0,M=u.length;_<M;_++){const m=u[_],p=a[m.materialIndex],v=Math.max(m.start,d.start),E=Math.min(o.count,Math.min(m.start+m.count,d.start+d.count));for(let T=v,w=E;T<w;T+=3){const b=o.getX(T),g=o.getX(T+1),y=o.getX(T+2);s=Hr(this,p,t,i,c,h,f,b,g,y),s&&(s.faceIndex=Math.floor(T/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{const _=Math.max(0,d.start),M=Math.min(o.count,d.start+d.count);for(let m=_,p=M;m<p;m+=3){const v=o.getX(m),E=o.getX(m+1),T=o.getX(m+2);s=Hr(this,a,t,i,c,h,f,v,E,T),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let _=0,M=u.length;_<M;_++){const m=u[_],p=a[m.materialIndex],v=Math.max(m.start,d.start),E=Math.min(l.count,Math.min(m.start+m.count,d.start+d.count));for(let T=v,w=E;T<w;T+=3){const b=T,g=T+1,y=T+2;s=Hr(this,p,t,i,c,h,f,b,g,y),s&&(s.faceIndex=Math.floor(T/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{const _=Math.max(0,d.start),M=Math.min(l.count,d.start+d.count);for(let m=_,p=M;m<p;m+=3){const v=m,E=m+1,T=m+2;s=Hr(this,a,t,i,c,h,f,v,E,T),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}}function qd(n,t,e,i,s,r,a,o){let l;if(t.side===rn?l=i.intersectTriangle(a,r,s,!0,o):l=i.intersectTriangle(s,r,a,t.side===qi,o),l===null)return null;zr.copy(o),zr.applyMatrix4(n.matrixWorld);const c=e.ray.origin.distanceTo(zr);return c<e.near||c>e.far?null:{distance:c,point:zr.clone(),object:n}}function Hr(n,t,e,i,s,r,a,o,l,c){n.getVertexPosition(o,Fr),n.getVertexPosition(l,Or),n.getVertexPosition(c,Br);const h=qd(n,t,e,i,Fr,Or,Br,Nc);if(h){const f=new H;In.getBarycoord(Nc,Fr,Or,Br,f),s&&(h.uv=In.getInterpolatedAttribute(s,o,l,c,f,new Dt)),r&&(h.uv1=In.getInterpolatedAttribute(r,o,l,c,f,new Dt)),a&&(h.normal=In.getInterpolatedAttribute(a,o,l,c,f,new H),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));const u={a:o,b:l,c,normal:new H,materialIndex:0};In.getNormal(Fr,Or,Br,u.normal),h.face=u,h.barycoord=f}return h}class Ku extends Ge{constructor(t=null,e=1,i=1,s,r,a,o,l,c=He,h=He,f,u){super(null,a,o,l,c,h,s,r,f,u),this.isDataTexture=!0,this.image={data:t,width:e,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class ki extends ai{constructor(t,e,i,s=1){super(t,e,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const ls=new se,Uc=new se,Gr=[],Fc=new bi,Yd=new se,zs=new Je,Hs=new Ji;class Kd extends Je{constructor(t,e,i){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new ki(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<i;s++)this.setMatrixAt(s,Yd)}computeBoundingBox(){const t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new bi),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<e;i++)this.getMatrixAt(i,ls),Fc.copy(t.boundingBox).applyMatrix4(ls),this.boundingBox.union(Fc)}computeBoundingSphere(){const t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new Ji),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<e;i++)this.getMatrixAt(i,ls),Hs.copy(t.boundingSphere).applyMatrix4(ls),this.boundingSphere.union(Hs)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),this.morphTexture=t.morphTexture!==null?t.morphTexture.clone():null,this.instanceColor=t.instanceColor!==null?t.instanceColor.clone():null,this.count=t.count,this.boundingBox=t.boundingBox!==null?t.boundingBox.clone():null,this.boundingSphere=t.boundingSphere!==null?t.boundingSphere.clone():null,this}getColorAt(t,e){return this.instanceColor===null?e.setRGB(1,1,1):e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){return e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){const i=e.morphTargetInfluences,s=this.morphTexture.source.data.data,r=i.length+1,a=t*r+1;for(let o=0;o<i.length;o++)i[o]=s[a+o]}raycast(t,e){const i=this.matrixWorld,s=this.count;if(zs.geometry=this.geometry,zs.material=this.material,zs.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Hs.copy(this.boundingSphere),Hs.applyMatrix4(i),t.ray.intersectsSphere(Hs)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,ls),Uc.multiplyMatrices(i,ls),zs.matrixWorld=Uc,zs.raycast(t,Gr);for(let a=0,o=Gr.length;a<o;a++){const l=Gr[a];l.instanceId=r,l.object=this,e.push(l)}Gr.length=0}}setColorAt(t,e){return this.instanceColor===null&&(this.instanceColor=new ki(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3),this}setMatrixAt(t,e){return e.toArray(this.instanceMatrix.array,t*16),this}setMorphAt(t,e){const i=e.morphTargetInfluences,s=i.length+1;this.morphTexture===null&&(this.morphTexture=new Ku(new Float32Array(s*this.count),s,this.count,Hl,Nn));const r=this.morphTexture.source.data.data;let a=0;for(let c=0;c<i.length;c++)a+=i[c];const o=this.geometry.morphTargetsRelative?1:1-a,l=s*t;return r[l]=o,r.set(i,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}}const Di=new Ji,Zd=new Dt(.5,.5),Vr=new H;class mr{constructor(t=new gi,e=new gi,i=new gi,s=new gi,r=new gi,a=new gi){this.planes=[t,e,i,s,r,a]}set(t,e,i,s,r,a){const o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(i),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){const e=this.planes;for(let i=0;i<6;i++)e[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,e=Un,i=!1){const s=this.planes,r=t.elements,a=r[0],o=r[1],l=r[2],c=r[3],h=r[4],f=r[5],u=r[6],d=r[7],_=r[8],M=r[9],m=r[10],p=r[11],v=r[12],E=r[13],T=r[14],w=r[15];if(s[0].setComponents(c-a,d-h,p-_,w-v).normalize(),s[1].setComponents(c+a,d+h,p+_,w+v).normalize(),s[2].setComponents(c+o,d+f,p+M,w+E).normalize(),s[3].setComponents(c-o,d-f,p-M,w-E).normalize(),i)s[4].setComponents(l,u,m,T).normalize(),s[5].setComponents(c-l,d-u,p-m,w-T).normalize();else if(s[4].setComponents(c-l,d-u,p-m,w-T).normalize(),e===Un)s[5].setComponents(c+l,d+u,p+m,w+T).normalize();else if(e===pr)s[5].setComponents(l,u,m,T).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Di.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Di.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Di)}intersectsSprite(t){Di.center.set(0,0,0);const e=Zd.distanceTo(t.center);return Di.radius=.7071067811865476+e,Di.applyMatrix4(t.matrixWorld),this.intersectsSphere(Di)}intersectsSphere(t){const e=this.planes,i=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(t){const e=this.planes;for(let i=0;i<6;i++){const s=e[i];if(Vr.x=s.normal.x>0?t.max.x:t.min.x,Vr.y=s.normal.y>0?t.max.y:t.min.y,Vr.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(Vr)<0)return!1}return!0}containsPoint(t){const e=this.planes;for(let i=0;i<6;i++)if(e[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}const Oc=new se;class Kl{constructor(){this.coordinateSystem=Un,this._frustums=[],this._count=0}setFromArrayCamera(t){const e=t.cameras,i=this._frustums;for(let s=0;s<e.length;s++){const r=e[s];Oc.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),i[s]===void 0&&(i[s]=new mr),i[s].setFromProjectionMatrix(Oc,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){const e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].intersectsObject(t))return!0;return!1}intersectsSprite(t){const e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].intersectsSprite(t))return!0;return!1}intersectsSphere(t){const e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].intersectsSphere(t))return!0;return!1}intersectsBox(t){const e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].intersectsBox(t))return!0;return!1}containsPoint(t){const e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;const e=this._frustums,i=t._frustums;for(let s=0;s<t._count;s++)e[s]===void 0&&(e[s]=new mr),e[s].copy(i[s]);return this._count=t._count,this}clone(){return new Kl().copy(this)}}class Zu extends Ge{constructor(t=[],e=ys,i,s,r,a,o,l,c,h){super(t,e,i,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class Tl extends Ge{constructor(t,e,i,s,r,a,o,l,c){super(t,e,i,s,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class bs extends Ge{constructor(t,e,i=Kn,s,r,a,o=He,l=He,c,h=yi,f=1){if(h!==yi&&h!==Mi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const u={width:t,height:e,depth:f};super(u,s,r,a,o,l,h,i,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new ql(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){const e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}}class $u extends bs{constructor(t,e=Kn,i=ys,s,r,a=He,o=He,l,c=yi){const h={width:t,height:t,depth:1},f=[h,h,h,h,h,h];super(t,t,e,i,s,r,a,o,l,c),this.image=f,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}}class Ju extends Ge{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}}class tn extends mn{constructor(t=1,e=1,i=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:i,widthSegments:s,heightSegments:r,depthSegments:a};const o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);const l=[],c=[],h=[],f=[];let u=0,d=0;_("z","y","x",-1,-1,i,e,t,a,r,0),_("z","y","x",1,-1,i,e,-t,a,r,1),_("x","z","y",1,1,t,i,e,s,a,2),_("x","z","y",1,-1,t,i,-e,s,a,3),_("x","y","z",1,-1,t,e,i,s,r,4),_("x","y","z",-1,-1,t,e,-i,s,r,5),this.setIndex(l),this.setAttribute("position",new Me(c,3)),this.setAttribute("normal",new Me(h,3)),this.setAttribute("uv",new Me(f,2));function _(M,m,p,v,E,T,w,b,g,y,I){const A=T/g,C=w/y,N=T/2,U=w/2,P=b/2,B=g+1,V=y+1;let O=0,tt=0;const X=new H;for(let j=0;j<V;j++){const et=j*C-U;for(let yt=0;yt<B;yt++){const Ft=yt*A-N;X[M]=Ft*v,X[m]=et*E,X[p]=P,c.push(X.x,X.y,X.z),X[M]=0,X[m]=0,X[p]=b>0?1:-1,h.push(X.x,X.y,X.z),f.push(yt/g),f.push(1-j/y),O+=1}}for(let j=0;j<y;j++)for(let et=0;et<g;et++){const yt=u+et+B*j,Ft=u+et+B*(j+1),$=u+(et+1)+B*(j+1),gt=u+(et+1)+B*j;l.push(yt,Ft,gt),l.push(Ft,$,gt),tt+=6}o.addGroup(d,tt,I),d+=tt,u+=O}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new tn(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}class Zl extends mn{constructor(t=1,e=1,i=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:t,height:e,capSegments:i,radialSegments:s,heightSegments:r},e=Math.max(0,e),i=Math.max(1,Math.floor(i)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));const a=[],o=[],l=[],c=[],h=e/2,f=Math.PI/2*t,u=e,d=2*f+u,_=i*2+r,M=s+1,m=new H,p=new H;for(let v=0;v<=_;v++){let E=0,T=0,w=0,b=0;if(v<=i){const I=v/i,A=I*Math.PI/2;T=-h-t*Math.cos(A),w=t*Math.sin(A),b=-t*Math.cos(A),E=I*f}else if(v<=i+r){const I=(v-i)/r;T=-h+I*e,w=t,b=0,E=f+I*u}else{const I=(v-i-r)/i,A=I*Math.PI/2;T=h+t*Math.sin(A),w=t*Math.cos(A),b=t*Math.sin(A),E=f+u+I*f}const g=Math.max(0,Math.min(1,E/d));let y=0;v===0?y=.5/s:v===_&&(y=-.5/s);for(let I=0;I<=s;I++){const A=I/s,C=A*Math.PI*2,N=Math.sin(C),U=Math.cos(C);p.x=-w*U,p.y=T,p.z=w*N,o.push(p.x,p.y,p.z),m.set(-w*U,b,w*N),m.normalize(),l.push(m.x,m.y,m.z),c.push(A+y,g)}if(v>0){const I=(v-1)*M;for(let A=0;A<s;A++){const C=I+A,N=I+A+1,U=v*M+A,P=v*M+A+1;a.push(C,N,U),a.push(N,P,U)}}}this.setIndex(a),this.setAttribute("position",new Me(o,3)),this.setAttribute("normal",new Me(l,3)),this.setAttribute("uv",new Me(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Zl(t.radius,t.height,t.capSegments,t.radialSegments,t.heightSegments)}}class La extends mn{constructor(t=1,e=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:i,heightSegments:s};const r=t/2,a=e/2,o=Math.floor(i),l=Math.floor(s),c=o+1,h=l+1,f=t/o,u=e/l,d=[],_=[],M=[],m=[];for(let p=0;p<h;p++){const v=p*u-a;for(let E=0;E<c;E++){const T=E*f-r;_.push(T,-v,0),M.push(0,0,1),m.push(E/o),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let v=0;v<o;v++){const E=v+c*p,T=v+c*(p+1),w=v+1+c*(p+1),b=v+1+c*p;d.push(E,T,b),d.push(T,w,b)}this.setIndex(d),this.setAttribute("position",new Me(_,3)),this.setAttribute("normal",new Me(M,3)),this.setAttribute("uv",new Me(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new La(t.width,t.height,t.widthSegments,t.heightSegments)}}class $l extends mn{constructor(t=1,e=32,i=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:i,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},e=Math.max(3,Math.floor(e)),i=Math.max(2,Math.floor(i));const l=Math.min(a+o,Math.PI);let c=0;const h=[],f=new H,u=new H,d=[],_=[],M=[],m=[];for(let p=0;p<=i;p++){const v=[],E=p/i,T=a+E*o,w=t*Math.cos(T),b=Math.sqrt(t*t-w*w);let g=0;p===0&&a===0?g=.5/e:p===i&&l===Math.PI&&(g=-.5/e);for(let y=0;y<=e;y++){const I=y/e,A=s+I*r;f.x=-b*Math.cos(A),f.y=w,f.z=b*Math.sin(A),_.push(f.x,f.y,f.z),u.copy(f).normalize(),M.push(u.x,u.y,u.z),m.push(I+g,1-E),v.push(c++)}h.push(v)}for(let p=0;p<i;p++)for(let v=0;v<e;v++){const E=h[p][v+1],T=h[p][v],w=h[p+1][v],b=h[p+1][v+1];(p!==0||a>0)&&d.push(E,T,b),(p!==i-1||l<Math.PI)&&d.push(T,w,b)}this.setIndex(d),this.setAttribute("position",new Me(_,3)),this.setAttribute("normal",new Me(M,3)),this.setAttribute("uv",new Me(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new $l(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}function As(n){const t={};for(const e in n){t[e]={};for(const i in n[e]){const s=n[e][i];if(Bc(s))s.isRenderTargetTexture?(It("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=s.clone();else if(Array.isArray(s))if(Bc(s[0])){const r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();t[e][i]=r}else t[e][i]=s.slice();else t[e][i]=s}}return t}function je(n){const t={};for(let e=0;e<n.length;e++){const i=As(n[e]);for(const s in i)t[s]=i[s]}return t}function Bc(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function $d(n){const t=[];for(let e=0;e<n.length;e++)t.push(n[e].clone());return t}function Qu(n){const t=n.getRenderTarget();return t===null?n.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Yt.workingColorSpace}const gr={clone:As,merge:je};var Jd=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Qd=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class nn extends Sr{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Jd,this.fragmentShader=Qd,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=As(t.uniforms),this.uniformsGroups=$d(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){const e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(const s in this.uniforms){const a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;const i={};for(const s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(e.extensions=i),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(const i in t.uniforms){const s=t.uniforms[i];switch(this.uniforms[i]={},s.type){case"t":this.uniforms[i].value=e[s.value]||null;break;case"c":this.uniforms[i].value=new Lt().setHex(s.value);break;case"v2":this.uniforms[i].value=new Dt().fromArray(s.value);break;case"v3":this.uniforms[i].value=new H().fromArray(s.value);break;case"v4":this.uniforms[i].value=new ye().fromArray(s.value);break;case"m3":this.uniforms[i].value=new zt().fromArray(s.value);break;case"m4":this.uniforms[i].value=new se().fromArray(s.value);break;default:this.uniforms[i].value=s.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(const i in t.extensions)this.extensions[i]=t.extensions[i];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}}class ju extends nn{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class Hi extends Sr{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Lt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Lt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=El,this.normalScale=new Dt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new oi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class jd extends Sr{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=cd,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class tp extends Sr{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}class tf extends Ve{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Lt(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}}class ep extends tf{constructor(t,e,i){super(t,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ve.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Lt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){const e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}}const po=new se,kc=new H,zc=new H;class np{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Dt(512,512),this.mapType=xn,this.map=null,this.mapPass=null,this.matrix=new se,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new mr,this._frameExtents=new Dt(1,1),this._viewportCount=1,this._viewports=[new ye(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){const e=this.camera;kc.setFromMatrixPosition(t.matrixWorld),e.position.copy(kc),zc.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(zc),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,i,s){po.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),i.setFromProjectionMatrix(po,t.coordinateSystem,t.reversedDepth);const r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;t.coordinateSystem===pr||t.reversedDepth?e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),e.multiply(po)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}const Wr=new H,Xr=new Ti,Hn=new H;class ef extends Ve{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new se,this.projectionMatrix=new se,this.projectionMatrixInverse=new se,this.coordinateSystem=Un,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(Wr,Xr,Hn),Hn.x===1&&Hn.y===1&&Hn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Wr,Xr,Hn.set(1,1,1)).invert()}updateWorldMatrix(t,e,i=!1){super.updateWorldMatrix(t,e,i),this.matrixWorld.decompose(Wr,Xr,Hn),Hn.x===1&&Hn.y===1&&Hn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Wr,Xr,Hn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}const pi=new H,Hc=new Dt,Gc=new Dt;class Ln extends ef{constructor(t=50,e=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const e=.5*this.getFilmHeight()/t;this.fov=yl*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(Xa*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return yl*2*Math.atan(Math.tan(Xa*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,i){pi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(pi.x,pi.y).multiplyScalar(-t/pi.z),pi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(pi.x,pi.y).multiplyScalar(-t/pi.z)}getViewSize(t,e){return this.getViewBounds(t,Hc,Gc),e.subVectors(Gc,Hc)}setViewOffset(t,e,i,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let e=t*Math.tan(Xa*.5*this.fov)/this.zoom,i=2*e,s=this.aspect*i,r=-.5*s;const a=this.view;if(this.view!==null&&this.view.enabled){const l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,e-=a.offsetY*i/c,s*=a.width/l,i*=a.height/c}const o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-i,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}}class Jl extends ef{constructor(t=-1,e=1,i=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=i,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,i,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=i-t,a=i+t,o=s+e,l=s-e;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}}class ip extends np{constructor(){super(new Jl(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class sp extends tf{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ve.DEFAULT_UP),this.updateMatrix(),this.target=new Ve,this.shadow=new ip}dispose(){super.dispose(),this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){const e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}}class rp extends mn{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){const t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}}const cs=-90,hs=1;class Ta extends Ve{constructor(t,e,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new Ln(cs,hs,t,e);s.layers=this.layers,this.add(s);const r=new Ln(cs,hs,t,e);r.layers=this.layers,this.add(r);const a=new Ln(cs,hs,t,e);a.layers=this.layers,this.add(a);const o=new Ln(cs,hs,t,e);o.layers=this.layers,this.add(o);const l=new Ln(cs,hs,t,e);l.layers=this.layers,this.add(l);const c=new Ln(cs,hs,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const t=this.coordinateSystem,e=this.children.concat(),[i,s,r,a,o,l]=e;for(const c of e)this.remove(c);if(t===Un)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===pr)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,a,o,l,c,h]=this.children,f=t.getRenderTarget(),u=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),_=t.xr.enabled;t.xr.enabled=!1;const M=i.texture.mipmapsAutoUpdate;i.texture.mipmapsAutoUpdate=!1;let m=!1;t.isWebGLRenderer===!0?m=t.state.buffers.depth.getReversed():m=t.reversedDepthBuffer,t.setRenderTarget(i,0,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(i,1,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(i,2,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(i,3,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),t.setRenderTarget(i,4,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),i.texture.mipmapsAutoUpdate=M,t.setRenderTarget(i,5,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,h),t.setRenderTarget(f,u,d),t.xr.enabled=_,i.texture.needsPMREMUpdate=!0}}class ap extends Ln{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}}class op{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(t){this._document=t,t.hidden!==void 0&&(this._pageVisibilityHandler=lp.bind(this),t.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(t){return this._timescale=t,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(t){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(t!==void 0?t:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}}function lp(){this._document.hidden===!1&&this.reset()}function Vc(n,t,e,i){const s=cp(i);switch(e){case Uu:return n*t;case Hl:return n*t/s.components*s.byteLength;case Gl:return n*t/s.components*s.byteLength;case Yi:return n*t*2/s.components*s.byteLength;case Vl:return n*t*2/s.components*s.byteLength;case Fu:return n*t*3/s.components*s.byteLength;case Yn:return n*t*4/s.components*s.byteLength;case Wl:return n*t*4/s.components*s.byteLength;case ca:case ha:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case ua:case fa:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case Yo:case Zo:return Math.max(n,16)*Math.max(t,8)/4;case qo:case Ko:return Math.max(n,8)*Math.max(t,8)/2;case $o:case Jo:case jo:case tl:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case Qo:case xa:case el:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case nl:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case il:return Math.floor((n+4)/5)*Math.floor((t+3)/4)*16;case sl:return Math.floor((n+4)/5)*Math.floor((t+4)/5)*16;case rl:return Math.floor((n+5)/6)*Math.floor((t+4)/5)*16;case al:return Math.floor((n+5)/6)*Math.floor((t+5)/6)*16;case ol:return Math.floor((n+7)/8)*Math.floor((t+4)/5)*16;case ll:return Math.floor((n+7)/8)*Math.floor((t+5)/6)*16;case cl:return Math.floor((n+7)/8)*Math.floor((t+7)/8)*16;case hl:return Math.floor((n+9)/10)*Math.floor((t+4)/5)*16;case ul:return Math.floor((n+9)/10)*Math.floor((t+5)/6)*16;case fl:return Math.floor((n+9)/10)*Math.floor((t+7)/8)*16;case dl:return Math.floor((n+9)/10)*Math.floor((t+9)/10)*16;case pl:return Math.floor((n+11)/12)*Math.floor((t+9)/10)*16;case ml:return Math.floor((n+11)/12)*Math.floor((t+11)/12)*16;case gl:case _l:case vl:return Math.ceil(n/4)*Math.ceil(t/4)*16;case xl:case Ml:return Math.ceil(n/4)*Math.ceil(t/4)*8;case Ma:case Sl:return Math.ceil(n/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function cp(n){switch(n){case xn:case Lu:return{byteLength:1,components:1};case dr:case Iu:case an:return{byteLength:2,components:1};case kl:case zl:return{byteLength:2,components:4};case Kn:case Bl:case Nn:return{byteLength:4,components:1};case Du:case Nu:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${n}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Ll}}));typeof window<"u"&&(window.__THREE__?It("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Ll);function nf(){let n=null,t=!1,e=null,i=null;function s(r,a){i=n.requestAnimationFrame(s),e(r,a)}return{start:function(){t!==!0&&e!==null&&n!==null&&(i=n.requestAnimationFrame(s),t=!0)},stop:function(){n!==null&&n.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){n=r}}}function hp(n){const t=new WeakMap;function e(o,l){const c=o.array,h=o.usage,f=c.byteLength,u=n.createBuffer();n.bindBuffer(l,u),n.bufferData(l,c,h),o.onUploadCallback();let d;if(c instanceof Float32Array)d=n.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)d=n.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?d=n.HALF_FLOAT:d=n.UNSIGNED_SHORT;else if(c instanceof Int16Array)d=n.SHORT;else if(c instanceof Uint32Array)d=n.UNSIGNED_INT;else if(c instanceof Int32Array)d=n.INT;else if(c instanceof Int8Array)d=n.BYTE;else if(c instanceof Uint8Array)d=n.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)d=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:u,type:d,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:f}}function i(o,l,c){const h=l.array,f=l.updateRanges;if(n.bindBuffer(c,o),f.length===0)n.bufferSubData(c,0,h);else{f.sort((d,_)=>d.start-_.start);let u=0;for(let d=1;d<f.length;d++){const _=f[u],M=f[d];M.start<=_.start+_.count+1?_.count=Math.max(_.count,M.start+M.count-_.start):(++u,f[u]=M)}f.length=u+1;for(let d=0,_=f.length;d<_;d++){const M=f[d];n.bufferSubData(c,M.start*h.BYTES_PER_ELEMENT,h,M.start,M.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const l=t.get(o);l&&(n.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var up=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,fp=`#ifdef USE_ALPHAHASH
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
#endif`,dp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,pp=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,mp=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,gp=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,_p=`#ifdef USE_AOMAP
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
#endif`,vp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,xp=`#ifdef USE_BATCHING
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
#endif`,Mp=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Sp=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Ep=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,yp=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Tp=`#ifdef USE_IRIDESCENCE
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
#endif`,bp=`#ifdef USE_BUMPMAP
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
#endif`,Ap=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,wp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Rp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Cp=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Pp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Lp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Ip=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Dp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Np=`#define PI 3.141592653589793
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
} // validated`,Up=`vec3 transformedNormal = objectNormal;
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
#endif`,Fp=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Op=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Bp=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,kp=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,zp="gl_FragColor = linearToOutputTexel( gl_FragColor );",Hp=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Gp=`#ifdef USE_ENVMAP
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
#endif`,Vp=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Wp=`#ifdef USE_ENVMAP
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
#endif`,Xp=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,qp=`#ifdef USE_ENVMAP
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
#endif`,Yp=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Kp=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Zp=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,$p=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Jp=`#ifdef USE_GRADIENTMAP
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
}`,Qp=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,jp=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,tm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,em=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,nm=`#ifdef USE_ENVMAP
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
#endif`,im=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,sm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,rm=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,am=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,om=`PhysicalMaterial material;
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
#endif`,lm=`uniform sampler2D dfgLUT;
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
}`,cm=`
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
#endif`,hm=`#if defined( RE_IndirectDiffuse )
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
#endif`,um=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,fm=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,dm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,pm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,mm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,gm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,_m=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,vm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,xm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Mm=`#if defined( USE_POINTS_UV )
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
#endif`,Sm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Em=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,ym=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Tm=`#if defined( USE_MORPHCOLORS )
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
#endif`,bm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Am=`#ifdef USE_MORPHTARGETS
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
#endif`,wm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Rm=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Cm=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Pm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Lm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Im=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Dm=`#ifdef USE_NORMALMAP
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
#endif`,Nm=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Um=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Fm=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Om=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Bm=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,km=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,zm=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Hm=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Gm=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Vm=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Wm=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Xm=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,qm=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Ym=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Km=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Zm=`float getShadowMask() {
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
}`,$m=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Jm=`#ifdef USE_SKINNING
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
#endif`,Qm=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,jm=`#ifdef USE_SKINNING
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
#endif`,t0=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,e0=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,n0=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,i0=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,s0=`#ifdef USE_TRANSMISSION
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
#endif`,r0=`#ifdef USE_TRANSMISSION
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
#endif`,a0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,o0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,l0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,c0=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const h0=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,u0=`uniform sampler2D t2D;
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
}`,f0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,d0=`uniform float backgroundBlurriness;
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
}`,p0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,m0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,g0=`#include <common>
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
}`,_0=`#if DEPTH_PACKING == 3200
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
}`,v0=`#define DISTANCE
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
}`,x0=`#define DISTANCE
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
}`,M0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,S0=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,E0=`uniform float scale;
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
}`,y0=`uniform vec3 diffuse;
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
}`,T0=`#include <common>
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
}`,b0=`uniform vec3 diffuse;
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
}`,A0=`#define LAMBERT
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
}`,w0=`#define LAMBERT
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
}`,R0=`#define MATCAP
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
}`,C0=`#define MATCAP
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
}`,P0=`#define NORMAL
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
}`,L0=`#define NORMAL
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
}`,I0=`#define PHONG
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
}`,D0=`#define PHONG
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
}`,N0=`#define STANDARD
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
}`,U0=`#define STANDARD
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
}`,F0=`#define TOON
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
}`,O0=`#define TOON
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
}`,B0=`uniform float size;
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
}`,k0=`uniform vec3 diffuse;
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
}`,z0=`#include <common>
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
}`,H0=`uniform vec3 color;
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
}`,G0=`uniform float rotation;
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
}`,V0=`uniform vec3 diffuse;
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
}`,Vt={alphahash_fragment:up,alphahash_pars_fragment:fp,alphamap_fragment:dp,alphamap_pars_fragment:pp,alphatest_fragment:mp,alphatest_pars_fragment:gp,aomap_fragment:_p,aomap_pars_fragment:vp,batching_pars_vertex:xp,batching_vertex:Mp,begin_vertex:Sp,beginnormal_vertex:Ep,bsdfs:yp,iridescence_fragment:Tp,bumpmap_pars_fragment:bp,clipping_planes_fragment:Ap,clipping_planes_pars_fragment:wp,clipping_planes_pars_vertex:Rp,clipping_planes_vertex:Cp,color_fragment:Pp,color_pars_fragment:Lp,color_pars_vertex:Ip,color_vertex:Dp,common:Np,defaultnormal_vertex:Up,displacementmap_pars_vertex:Fp,displacementmap_vertex:Op,emissivemap_fragment:Bp,emissivemap_pars_fragment:kp,colorspace_fragment:zp,colorspace_pars_fragment:Hp,envmap_fragment:Gp,envmap_common_pars_fragment:Vp,envmap_pars_fragment:Wp,envmap_pars_vertex:Xp,envmap_physical_pars_fragment:nm,envmap_vertex:qp,fog_vertex:Yp,fog_pars_vertex:Kp,fog_fragment:Zp,fog_pars_fragment:$p,gradientmap_pars_fragment:Jp,lightmap_pars_fragment:Qp,lights_lambert_fragment:jp,lights_lambert_pars_fragment:tm,lights_pars_begin:em,lights_toon_fragment:im,lights_toon_pars_fragment:sm,lights_phong_fragment:rm,lights_phong_pars_fragment:am,lights_physical_fragment:om,lights_physical_pars_fragment:lm,lights_fragment_begin:cm,lights_fragment_maps:hm,lights_fragment_end:um,lightprobes_pars_fragment:fm,logdepthbuf_fragment:dm,logdepthbuf_pars_fragment:pm,logdepthbuf_pars_vertex:mm,logdepthbuf_vertex:gm,map_fragment:_m,map_pars_fragment:vm,map_particle_fragment:xm,map_particle_pars_fragment:Mm,metalnessmap_fragment:Sm,metalnessmap_pars_fragment:Em,morphinstance_vertex:ym,morphcolor_vertex:Tm,morphnormal_vertex:bm,morphtarget_pars_vertex:Am,morphtarget_vertex:wm,normal_fragment_begin:Rm,normal_fragment_maps:Cm,normal_pars_fragment:Pm,normal_pars_vertex:Lm,normal_vertex:Im,normalmap_pars_fragment:Dm,clearcoat_normal_fragment_begin:Nm,clearcoat_normal_fragment_maps:Um,clearcoat_pars_fragment:Fm,iridescence_pars_fragment:Om,opaque_fragment:Bm,packing:km,premultiplied_alpha_fragment:zm,project_vertex:Hm,dithering_fragment:Gm,dithering_pars_fragment:Vm,roughnessmap_fragment:Wm,roughnessmap_pars_fragment:Xm,shadowmap_pars_fragment:qm,shadowmap_pars_vertex:Ym,shadowmap_vertex:Km,shadowmask_pars_fragment:Zm,skinbase_vertex:$m,skinning_pars_vertex:Jm,skinning_vertex:Qm,skinnormal_vertex:jm,specularmap_fragment:t0,specularmap_pars_fragment:e0,tonemapping_fragment:n0,tonemapping_pars_fragment:i0,transmission_fragment:s0,transmission_pars_fragment:r0,uv_pars_fragment:a0,uv_pars_vertex:o0,uv_vertex:l0,worldpos_vertex:c0,background_vert:h0,background_frag:u0,backgroundCube_vert:f0,backgroundCube_frag:d0,cube_vert:p0,cube_frag:m0,depth_vert:g0,depth_frag:_0,distance_vert:v0,distance_frag:x0,equirect_vert:M0,equirect_frag:S0,linedashed_vert:E0,linedashed_frag:y0,meshbasic_vert:T0,meshbasic_frag:b0,meshlambert_vert:A0,meshlambert_frag:w0,meshmatcap_vert:R0,meshmatcap_frag:C0,meshnormal_vert:P0,meshnormal_frag:L0,meshphong_vert:I0,meshphong_frag:D0,meshphysical_vert:N0,meshphysical_frag:U0,meshtoon_vert:F0,meshtoon_frag:O0,points_vert:B0,points_frag:k0,shadow_vert:z0,shadow_frag:H0,sprite_vert:G0,sprite_frag:V0},mt={common:{diffuse:{value:new Lt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new zt},alphaMap:{value:null},alphaMapTransform:{value:new zt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new zt}},envmap:{envMap:{value:null},envMapRotation:{value:new zt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new zt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new zt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new zt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new zt},normalScale:{value:new Dt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new zt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new zt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new zt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new zt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Lt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Lt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new zt},alphaTest:{value:0},uvTransform:{value:new zt}},sprite:{diffuse:{value:new Lt(16777215)},opacity:{value:1},center:{value:new Dt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new zt},alphaMap:{value:null},alphaMapTransform:{value:new zt},alphaTest:{value:0}}},Xn={basic:{uniforms:je([mt.common,mt.specularmap,mt.envmap,mt.aomap,mt.lightmap,mt.fog]),vertexShader:Vt.meshbasic_vert,fragmentShader:Vt.meshbasic_frag},lambert:{uniforms:je([mt.common,mt.specularmap,mt.envmap,mt.aomap,mt.lightmap,mt.emissivemap,mt.bumpmap,mt.normalmap,mt.displacementmap,mt.fog,mt.lights,{emissive:{value:new Lt(0)},envMapIntensity:{value:1}}]),vertexShader:Vt.meshlambert_vert,fragmentShader:Vt.meshlambert_frag},phong:{uniforms:je([mt.common,mt.specularmap,mt.envmap,mt.aomap,mt.lightmap,mt.emissivemap,mt.bumpmap,mt.normalmap,mt.displacementmap,mt.fog,mt.lights,{emissive:{value:new Lt(0)},specular:{value:new Lt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Vt.meshphong_vert,fragmentShader:Vt.meshphong_frag},standard:{uniforms:je([mt.common,mt.envmap,mt.aomap,mt.lightmap,mt.emissivemap,mt.bumpmap,mt.normalmap,mt.displacementmap,mt.roughnessmap,mt.metalnessmap,mt.fog,mt.lights,{emissive:{value:new Lt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Vt.meshphysical_vert,fragmentShader:Vt.meshphysical_frag},toon:{uniforms:je([mt.common,mt.aomap,mt.lightmap,mt.emissivemap,mt.bumpmap,mt.normalmap,mt.displacementmap,mt.gradientmap,mt.fog,mt.lights,{emissive:{value:new Lt(0)}}]),vertexShader:Vt.meshtoon_vert,fragmentShader:Vt.meshtoon_frag},matcap:{uniforms:je([mt.common,mt.bumpmap,mt.normalmap,mt.displacementmap,mt.fog,{matcap:{value:null}}]),vertexShader:Vt.meshmatcap_vert,fragmentShader:Vt.meshmatcap_frag},points:{uniforms:je([mt.points,mt.fog]),vertexShader:Vt.points_vert,fragmentShader:Vt.points_frag},dashed:{uniforms:je([mt.common,mt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Vt.linedashed_vert,fragmentShader:Vt.linedashed_frag},depth:{uniforms:je([mt.common,mt.displacementmap]),vertexShader:Vt.depth_vert,fragmentShader:Vt.depth_frag},normal:{uniforms:je([mt.common,mt.bumpmap,mt.normalmap,mt.displacementmap,{opacity:{value:1}}]),vertexShader:Vt.meshnormal_vert,fragmentShader:Vt.meshnormal_frag},sprite:{uniforms:je([mt.sprite,mt.fog]),vertexShader:Vt.sprite_vert,fragmentShader:Vt.sprite_frag},background:{uniforms:{uvTransform:{value:new zt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Vt.background_vert,fragmentShader:Vt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new zt}},vertexShader:Vt.backgroundCube_vert,fragmentShader:Vt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Vt.cube_vert,fragmentShader:Vt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Vt.equirect_vert,fragmentShader:Vt.equirect_frag},distance:{uniforms:je([mt.common,mt.displacementmap,{referencePosition:{value:new H},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Vt.distance_vert,fragmentShader:Vt.distance_frag},shadow:{uniforms:je([mt.lights,mt.fog,{color:{value:new Lt(0)},opacity:{value:1}}]),vertexShader:Vt.shadow_vert,fragmentShader:Vt.shadow_frag}};Xn.physical={uniforms:je([Xn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new zt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new zt},clearcoatNormalScale:{value:new Dt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new zt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new zt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new zt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new zt},sheen:{value:0},sheenColor:{value:new Lt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new zt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new zt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new zt},transmissionSamplerSize:{value:new Dt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new zt},attenuationDistance:{value:0},attenuationColor:{value:new Lt(0)},specularColor:{value:new Lt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new zt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new zt},anisotropyVector:{value:new Dt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new zt}}]),vertexShader:Vt.meshphysical_vert,fragmentShader:Vt.meshphysical_frag};const qr={r:0,b:0,g:0},W0=new se,sf=new zt;sf.set(-1,0,0,0,1,0,0,0,1);function X0(n,t,e,i,s,r){const a=new Lt(0);let o=s===!0?0:1,l,c,h=null,f=0,u=null;function d(v){let E=v.isScene===!0?v.background:null;if(E&&E.isTexture){const T=v.backgroundBlurriness>0;E=t.get(E,T)}return E}function _(v){let E=!1;const T=d(v);T===null?m(a,o):T&&T.isColor&&(m(T,1),E=!0);const w=n.xr.getEnvironmentBlendMode();w==="additive"?e.buffers.color.setClear(0,0,0,1,r):w==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(n.autoClear||E)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function M(v,E){const T=d(E);T&&T.isCubeTexture?(c===void 0&&(c=new Je(new tn(1,1,1),new nn({name:"BackgroundCubeMaterial",uniforms:As(Xn.backgroundCube.uniforms),vertexShader:Xn.backgroundCube.vertexShader,fragmentShader:Xn.backgroundCube.fragmentShader,side:rn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(w,b,g){this.matrixWorld.copyPosition(g.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(c)),c.material.uniforms.envMap.value=T,c.material.uniforms.backgroundBlurriness.value=E.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=E.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(W0.makeRotationFromEuler(E.backgroundRotation)).transpose(),T.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(sf),c.material.toneMapped=Yt.getTransfer(T.colorSpace)!==jt,(h!==T||f!==T.version||u!==n.toneMapping)&&(c.material.needsUpdate=!0,h=T,f=T.version,u=n.toneMapping),c.layers.enableAll(),v.unshift(c,c.geometry,c.material,0,0,null)):T&&T.isTexture&&(l===void 0&&(l=new Je(new La(2,2),new nn({name:"BackgroundMaterial",uniforms:As(Xn.background.uniforms),vertexShader:Xn.background.vertexShader,fragmentShader:Xn.background.fragmentShader,side:qi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(l)),l.material.uniforms.t2D.value=T,l.material.uniforms.backgroundIntensity.value=E.backgroundIntensity,l.material.toneMapped=Yt.getTransfer(T.colorSpace)!==jt,T.matrixAutoUpdate===!0&&T.updateMatrix(),l.material.uniforms.uvTransform.value.copy(T.matrix),(h!==T||f!==T.version||u!==n.toneMapping)&&(l.material.needsUpdate=!0,h=T,f=T.version,u=n.toneMapping),l.layers.enableAll(),v.unshift(l,l.geometry,l.material,0,0,null))}function m(v,E){v.getRGB(qr,Qu(n)),e.buffers.color.setClear(qr.r,qr.g,qr.b,E,r)}function p(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(v,E=1){a.set(v),o=E,m(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(v){o=v,m(a,o)},render:_,addToRenderList:M,dispose:p}}function q0(n,t){const e=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=u(null);let r=s,a=!1;function o(C,N,U,P,B){let V=!1;const O=f(C,P,U,N);r!==O&&(r=O,c(r.object)),V=d(C,P,U,B),V&&_(C,P,U,B),B!==null&&t.update(B,n.ELEMENT_ARRAY_BUFFER),(V||a)&&(a=!1,T(C,N,U,P),B!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,t.get(B).buffer))}function l(){return n.createVertexArray()}function c(C){return n.bindVertexArray(C)}function h(C){return n.deleteVertexArray(C)}function f(C,N,U,P){const B=P.wireframe===!0;let V=i[N.id];V===void 0&&(V={},i[N.id]=V);const O=C.isInstancedMesh===!0?C.id:0;let tt=V[O];tt===void 0&&(tt={},V[O]=tt);let X=tt[U.id];X===void 0&&(X={},tt[U.id]=X);let j=X[B];return j===void 0&&(j=u(l()),X[B]=j),j}function u(C){const N=[],U=[],P=[];for(let B=0;B<e;B++)N[B]=0,U[B]=0,P[B]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:N,enabledAttributes:U,attributeDivisors:P,object:C,attributes:{},index:null}}function d(C,N,U,P){const B=r.attributes,V=N.attributes;let O=0;const tt=U.getAttributes();for(const X in tt)if(tt[X].location>=0){const et=B[X];let yt=V[X];if(yt===void 0&&(X==="instanceMatrix"&&C.instanceMatrix&&(yt=C.instanceMatrix),X==="instanceColor"&&C.instanceColor&&(yt=C.instanceColor)),et===void 0||et.attribute!==yt||yt&&et.data!==yt.data)return!0;O++}return r.attributesNum!==O||r.index!==P}function _(C,N,U,P){const B={},V=N.attributes;let O=0;const tt=U.getAttributes();for(const X in tt)if(tt[X].location>=0){let et=V[X];et===void 0&&(X==="instanceMatrix"&&C.instanceMatrix&&(et=C.instanceMatrix),X==="instanceColor"&&C.instanceColor&&(et=C.instanceColor));const yt={};yt.attribute=et,et&&et.data&&(yt.data=et.data),B[X]=yt,O++}r.attributes=B,r.attributesNum=O,r.index=P}function M(){const C=r.newAttributes;for(let N=0,U=C.length;N<U;N++)C[N]=0}function m(C){p(C,0)}function p(C,N){const U=r.newAttributes,P=r.enabledAttributes,B=r.attributeDivisors;U[C]=1,P[C]===0&&(n.enableVertexAttribArray(C),P[C]=1),B[C]!==N&&(n.vertexAttribDivisor(C,N),B[C]=N)}function v(){const C=r.newAttributes,N=r.enabledAttributes;for(let U=0,P=N.length;U<P;U++)N[U]!==C[U]&&(n.disableVertexAttribArray(U),N[U]=0)}function E(C,N,U,P,B,V,O){O===!0?n.vertexAttribIPointer(C,N,U,B,V):n.vertexAttribPointer(C,N,U,P,B,V)}function T(C,N,U,P){M();const B=P.attributes,V=U.getAttributes(),O=N.defaultAttributeValues;for(const tt in V){const X=V[tt];if(X.location>=0){let j=B[tt];if(j===void 0&&(tt==="instanceMatrix"&&C.instanceMatrix&&(j=C.instanceMatrix),tt==="instanceColor"&&C.instanceColor&&(j=C.instanceColor)),j!==void 0){const et=j.normalized,yt=j.itemSize,Ft=t.get(j);if(Ft===void 0)continue;const $=Ft.buffer,gt=Ft.type,Mt=Ft.bytesPerElement,Rt=gt===n.INT||gt===n.UNSIGNED_INT||j.gpuType===Bl;if(j.isInterleavedBufferAttribute){const _t=j.data,Bt=_t.isInterleavedBuffer===!0?_t.stride:_t.itemSize,Te=j.offset;if(_t.isInstancedInterleavedBuffer||_t.isInstancedBufferAttribute){for(let Pt=0;Pt<X.locationSize;Pt++)p(X.location+Pt,_t.meshPerAttribute);C.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=_t.meshPerAttribute*_t.count)}else for(let Pt=0;Pt<X.locationSize;Pt++)m(X.location+Pt);n.bindBuffer(n.ARRAY_BUFFER,$);for(let Pt=0;Pt<X.locationSize;Pt++)E(X.location+Pt,yt/X.locationSize,gt,et,Bt*Mt,(Te+yt/X.locationSize*Pt)*Mt,Rt)}else{if(j.isInstancedBufferAttribute){for(let _t=0;_t<X.locationSize;_t++)p(X.location+_t,j.meshPerAttribute);C.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let _t=0;_t<X.locationSize;_t++)m(X.location+_t);n.bindBuffer(n.ARRAY_BUFFER,$);for(let _t=0;_t<X.locationSize;_t++)E(X.location+_t,yt/X.locationSize,gt,et,yt*Mt,yt/X.locationSize*_t*Mt,Rt)}}else if(O!==void 0){const et=O[tt];if(et!==void 0)switch(et.length){case 2:n.vertexAttrib2fv(X.location,et);break;case 3:n.vertexAttrib3fv(X.location,et);break;case 4:n.vertexAttrib4fv(X.location,et);break;default:n.vertexAttrib1fv(X.location,et)}}}}v()}function w(){I();for(const C in i){const N=i[C];for(const U in N){const P=N[U];for(const B in P){const V=P[B];for(const O in V)h(V[O].object),delete V[O];delete P[B]}}delete i[C]}}function b(C){if(i[C.id]===void 0)return;const N=i[C.id];for(const U in N){const P=N[U];for(const B in P){const V=P[B];for(const O in V)h(V[O].object),delete V[O];delete P[B]}}delete i[C.id]}function g(C){for(const N in i){const U=i[N];for(const P in U){const B=U[P];if(B[C.id]===void 0)continue;const V=B[C.id];for(const O in V)h(V[O].object),delete V[O];delete B[C.id]}}}function y(C){for(const N in i){const U=i[N],P=C.isInstancedMesh===!0?C.id:0,B=U[P];if(B!==void 0){for(const V in B){const O=B[V];for(const tt in O)h(O[tt].object),delete O[tt];delete B[V]}delete U[P],Object.keys(U).length===0&&delete i[N]}}}function I(){A(),a=!0,r!==s&&(r=s,c(r.object))}function A(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:I,resetDefaultState:A,dispose:w,releaseStatesOfGeometry:b,releaseStatesOfObject:y,releaseStatesOfProgram:g,initAttributes:M,enableAttribute:m,disableUnusedAttributes:v}}function Y0(n,t,e){let i;function s(l){i=l}function r(l,c){n.drawArrays(i,l,c),e.update(c,i,1)}function a(l,c,h){h!==0&&(n.drawArraysInstanced(i,l,c,h),e.update(c,i,h))}function o(l,c,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,c,0,h);let u=0;for(let d=0;d<h;d++)u+=c[d];e.update(u,i,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function K0(n,t,e,i){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){const g=t.get("EXT_texture_filter_anisotropic");s=n.getParameter(g.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(g){return!(g!==Yn&&i.convert(g)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(g){const y=g===an&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(g!==xn&&g!==Nn&&!y&&i.convert(g)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE))}function l(g){if(g==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";g="mediump"}return g==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp";const h=l(c);h!==c&&(It("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const f=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),u=e.logarithmicDepthBuffer===!0&&f===!1;e.reversedDepthBuffer===!0&&f===!1&&It("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&f===!0&&It("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");const d=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),_=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),M=n.getParameter(n.MAX_TEXTURE_SIZE),m=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),p=n.getParameter(n.MAX_VERTEX_ATTRIBS),v=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),E=n.getParameter(n.MAX_VARYING_VECTORS),T=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),w=n.getParameter(n.MAX_SAMPLES),b=n.getParameter(n.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:u,reversedDepthBuffer:f,maxTextures:d,maxVertexTextures:_,maxTextureSize:M,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:v,maxVaryings:E,maxFragmentUniforms:T,maxSamples:w,samples:b}}function Z0(n){const t=this;let e=null,i=0,s=!1,r=!1;const a=new gi,o=new zt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(f,u){const d=f.length!==0||u||i!==0||s;return s=u,i=f.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,u){e=h(f,u,0)},this.setState=function(f,u,d){const _=f.clippingPlanes,M=f.clipIntersection,m=f.clipShadows,p=n.get(f);if(!s||_===null||_.length===0||r&&!m)r?h(null):c();else{const v=r?0:i,E=v*4;let T=p.clippingState||null;l.value=T,T=h(_,u,E,d);for(let w=0;w!==E;++w)T[w]=e[w];p.clippingState=T,this.numIntersection=M?this.numPlanes:0,this.numPlanes+=v}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function h(f,u,d,_){const M=f!==null?f.length:0;let m=null;if(M!==0){if(m=l.value,_!==!0||m===null){const p=d+M*4,v=u.matrixWorldInverse;o.getNormalMatrix(v),(m===null||m.length<p)&&(m=new Float32Array(p));for(let E=0,T=d;E!==M;++E,T+=4)a.copy(f[E]).applyMatrix4(v,o),a.normal.toArray(m,T),m[T+3]=a.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=M,t.numIntersection=0,m}}class Ia extends pn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;const i={width:t,height:t,depth:1},s=[i,i,i,i,i,i];this.texture=new Zu(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new tn(5,5,5),r=new nn({name:"CubemapFromEquirect",uniforms:As(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:rn,blending:Wi});r.uniforms.tEquirect.value=e;const a=new Je(s,r),o=e.minFilter;return e.minFilter===xi&&(e.minFilter=Oe),new Ta(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e=!0,i=!0,s=!0){const r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,i,s);t.setRenderTarget(r)}}const Wc=256,$0=3,J0=20,rf=256,af=16,Q0=3,j0=new H,tg=new Lt;class _r{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Ta(1,10,null),this._boxMesh=new Je(new tn(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,i=.1,s=100,r={}){const{size:a=256,position:o=j0}=r,l=this._renderer;this._setSize(a);const c=this._allocateTarget(),h=this._getSourceTarget(!0);e>0&&(h.texture.mipmapsAutoUpdate=!1);const f=l.autoClear,u=l.autoClearColor,d=l.autoClearDepth,_=l.autoClearStencil,M=t.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,M===null&&(t.background=l.getClearColor(tg));const m=new Ta(i,s,h);return m.position.copy(o),m.update(l,t),l.autoClear=f,l.autoClearColor=u,l.autoClearDepth=d,l.autoClearStencil=_,t.background=M,e>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,e)),this._applyPMREM(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Yc(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=qc(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(Wc,yd(t))}_fromTexture(t,e){t.mapping===ys||t.mapping===fr?this._setSize(t.image.length===0?Wc:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);const i=e||this._allocateTarget();return this._textureToCubemap(t),this._applyPMREM(i),i}_allocateTarget(){const t=this._cubeSize,e=Xc(t,!1,!1),i=Math.log2(t)-$0;for(let s=0;s<=i;s++)e.texture.mipmaps.push({width:t>>s,height:t>>s});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){const e=this._cubeSize,i=this._sourceTarget;return(i===null||i.width!==e||t&&i.depthBuffer===!1)&&(i!==null&&i.dispose(),this._sourceTarget=Xc(e,!0,t)),this._sourceTarget}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(t,e,i){const s=this._boxMesh,r=this._cubeCamera;s.material=i,r.renderTarget=t,r.activeMipmapLevel=e;const a=t.width>>e;t.viewport.set(0,0,a,a),r.update(this._renderer,s),t.viewport.set(0,0,t.width,t.height)}_textureToCubemap(t){let e;t.mapping===ys||t.mapping===fr?(this._cubemapMaterial===null&&(this._cubemapMaterial=Yc()),e=this._cubemapMaterial,e.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=qc()),e=this._equirectMaterial),e.uniforms.envMap.value=t,this._renderCube(this._getSourceTarget(),0,e)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=eg(),this._integrationMaterial=ng());const e=this._cubeSize,i=t.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;const r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/af);for(let a=0;a<=i;a++){const o=_r.lodToRoughness(a,i);if(a>i-Q0)r.roughness.value=o,this._renderCube(t,a,this._integrationMaterial);else{const l=o>0?Math.log2(e)+.5*Math.log2(6/(rf*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=l,this._renderCube(t,a,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=ig());const i=this._blurMaterial,s=i.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(t,0,i),s.envMap.value=t.texture,this._renderCube(r,0,i)}}function Xc(n,t,e){return new Ia(n,{minFilter:xi,generateMipmaps:t,type:an,colorSpace:Sa,depthBuffer:e})}function Er(n,t,e){return new nn({name:n,uniforms:t,vertexShader:Vt.cube_vert,fragmentShader:e,side:rn,blending:Wi,depthTest:!1,depthWrite:!1})}function eg(){return Er("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${rf}u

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
	`)}function ng(){return Er("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:af}},`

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
	`)}function ig(){return Er("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${J0}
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
	`)}function qc(){return Er("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function Yc(){return Er("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function sg(n){let t=new WeakMap,e=new WeakMap,i=null;function s(u,d=!1){return u==null?null:d?a(u):r(u)}function r(u){if(u&&u.isTexture){const d=u.mapping;if(d===Ha||d===Ga)if(t.has(u)){const _=t.get(u).texture;return o(_,u.mapping)}else{const _=u.image;if(_&&_.height>0){const M=new Ia(_.height);return M.fromEquirectangularTexture(n,u),t.set(u,M),u.addEventListener("dispose",c),o(M.texture,u.mapping)}else return null}}return u}function a(u){if(u&&u.isTexture&&u.isPMREMTexture!==!0){const d=u.mapping,_=d===Ha||d===Ga,M=d===ys||d===fr;if(_||M){let m=e.get(u);const p=m!==void 0?m.texture.pmremVersion:0;if(u.isRenderTargetTexture&&u.pmremVersion!==p)return i===null&&(i=new _r(n)),m=_?i.fromEquirectangular(u,m):i.fromCubemap(u,m),m.texture.pmremVersion=u.pmremVersion,e.set(u,m),m.texture;if(m!==void 0)return m.texture;{const v=u.image;return _&&v&&v.height>0||M&&v&&l(v)?(i===null&&(i=new _r(n)),m=_?i.fromEquirectangular(u):i.fromCubemap(u),m.texture.pmremVersion=u.pmremVersion,e.set(u,m),u.addEventListener("dispose",h),m.texture):null}}}return u}function o(u,d){return d===Ha?u.mapping=ys:d===Ga&&(u.mapping=fr),u}function l(u){let d=0;const _=6;for(let M=0;M<_;M++)u[M]!==void 0&&d++;return d===_}function c(u){const d=u.target;d.removeEventListener("dispose",c);const _=t.get(d);_!==void 0&&(t.delete(d),_.dispose())}function h(u){const d=u.target;d.removeEventListener("dispose",h);const _=e.get(d);_!==void 0&&(e.delete(d),_.dispose())}function f(){t=new WeakMap,e=new WeakMap,i!==null&&(i.dispose(),i=null)}return{get:s,dispose:f}}function rg(n){const t={};function e(i){if(t[i]!==void 0)return t[i];const s=n.getExtension(i);return t[i]=s,s}return{has:function(i){return e(i)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(i){const s=e(i);return s===null&&da("WebGLRenderer: "+i+" extension not supported."),s}}}function ag(n,t,e,i){const s={},r=new WeakMap,a=new FinalizationRegistry(_=>delete s[_]);function o(_){l(_.target)}function l(_){_.index!==null&&t.remove(_.index);for(const m in _.attributes)t.remove(_.attributes[m]);_.removeEventListener("dispose",o),delete s[_.id],a.unregister(_);const M=r.get(_);M&&(t.remove(M),r.delete(_)),i.releaseStatesOfGeometry(_),_.isInstancedBufferGeometry===!0&&delete _._maxInstanceCount,e.memory.geometries--}function c(_,M){return s[M.id]!==void 0||(M.addEventListener("dispose",o),s[M.id]=new WeakRef(M),a.register(M,M.id,M),e.memory.geometries++),M}function h(_){const M=_.attributes;for(const m in M)t.update(M[m],n.ARRAY_BUFFER)}function f(_){const M=_.index,m=_.attributes.position;let p=0;if(m===void 0)return;const v=M!==null?M.array.length:m.array.length/3-1,E=m.count>=65535?qu:Xu,T=new E(Math.ceil(v/3)*6,1),w=T.array;if(M!==null){const g=M.array;p=M.version;for(let y=0,I=0;y<v;y+=3){const A=g[y+0],C=g[y+1],N=g[y+2];w[I++]=A,w[I++]=C,w[I++]=C,w[I++]=N,w[I++]=N,w[I++]=A}}else{p=m.version;for(let g=0,y=0;g<v;g+=3){const I=g+0,A=g+1,C=g+2;w[y++]=I,w[y++]=A,w[y++]=A,w[y++]=C,w[y++]=C,w[y++]=I}}T.version=p;const b=r.get(_);b&&t.remove(b),r.set(_,T)}function u(_){const M=r.get(_);if(M){const m=_.index;m!==null&&M.version<m.version&&f(_)}else f(_);return r.get(_)}function d(){for(const _ in s){const M=s[_].deref();M!==void 0&&l(M)}}return{get:c,update:h,getWireframeAttribute:u,dispose:d}}function og(n,t,e){let i;function s(f){i=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function l(f,u){n.drawElements(i,u,r,f*a),e.update(u,i,1)}function c(f,u,d){d!==0&&(n.drawElementsInstanced(i,u,r,f*a,d),e.update(u,i,d))}function h(f,u,d){if(d===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,u,0,r,f,0,d);let M=0;for(let m=0;m<d;m++)M+=u[m];e.update(M,i,1)}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function lg(n){const t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,a,o){switch(e.calls++,a){case n.TRIANGLES:e.triangles+=o*(r/3);break;case n.LINES:e.lines+=o*(r/2);break;case n.LINE_STRIP:e.lines+=o*(r-1);break;case n.LINE_LOOP:e.lines+=o*r;break;case n.POINTS:e.points+=o*r;break;default:Qt("WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:i}}function cg(n,t,e){const i=new WeakMap,s=new ye;function r(a,o,l){const c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,f=h!==void 0?h.length:0;let u=i.get(o);if(u===void 0||u.count!==f){let A=function(){y.dispose(),i.delete(o),o.removeEventListener("dispose",A)};var d=A;u!==void 0&&u.texture.dispose();const _=o.morphAttributes.position!==void 0,M=o.morphAttributes.normal!==void 0,m=o.morphAttributes.color!==void 0,p=o.morphAttributes.position||[],v=o.morphAttributes.normal||[],E=o.morphAttributes.color||[];let T=0;_===!0&&(T=1),M===!0&&(T=2),m===!0&&(T=3);let w=o.attributes.position.count*T,b=1;w>t.maxTextureSize&&(b=Math.ceil(w/t.maxTextureSize),w=t.maxTextureSize);const g=new Float32Array(w*b*4*f),y=new Hu(g,w,b,f);y.type=Nn,y.needsUpdate=!0;const I=T*4;for(let C=0;C<f;C++){const N=p[C],U=v[C],P=E[C],B=w*b*4*C;for(let V=0;V<N.count;V++){const O=V*I;_===!0&&(s.fromBufferAttribute(N,V),g[B+O+0]=s.x,g[B+O+1]=s.y,g[B+O+2]=s.z,g[B+O+3]=0),M===!0&&(s.fromBufferAttribute(U,V),g[B+O+4]=s.x,g[B+O+5]=s.y,g[B+O+6]=s.z,g[B+O+7]=0),m===!0&&(s.fromBufferAttribute(P,V),g[B+O+8]=s.x,g[B+O+9]=s.y,g[B+O+10]=s.z,g[B+O+11]=P.itemSize===4?s.w:1)}}u={count:f,texture:y,size:new Dt(w,b)},i.set(o,u),o.addEventListener("dispose",A)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(n,"morphTexture",a.morphTexture,e);else{let _=0;for(let m=0;m<c.length;m++)_+=c[m];const M=o.morphTargetsRelative?1:1-_;l.getUniforms().setValue(n,"morphTargetBaseInfluence",M),l.getUniforms().setValue(n,"morphTargetInfluences",c)}l.getUniforms().setValue(n,"morphTargetsTexture",u.texture,e),l.getUniforms().setValue(n,"morphTargetsTextureSize",u.size)}return{update:r}}function hg(n,t,e,i,s){let r=new WeakMap;function a(c){const h=s.render.frame,f=c.geometry,u=t.get(c,f);if(r.get(u)!==h&&(t.update(u),r.set(u,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(e.update(c.instanceMatrix,n.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,n.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){const d=c.skeleton;r.get(d)!==h&&(d.update(),r.set(d,h))}return u}function o(){r=new WeakMap}function l(c){const h=c.target;h.removeEventListener("dispose",l),i.releaseStatesOfObject(h),e.remove(h.instanceMatrix),h.instanceColor!==null&&e.remove(h.instanceColor)}return{update:a,dispose:o}}const ug={[Il]:"LINEAR_TONE_MAPPING",[Dl]:"REINHARD_TONE_MAPPING",[Nl]:"CINEON_TONE_MAPPING",[Pa]:"ACES_FILMIC_TONE_MAPPING",[Fl]:"AGX_TONE_MAPPING",[Ol]:"NEUTRAL_TONE_MAPPING",[Ul]:"CUSTOM_TONE_MAPPING"};function fg(n,t,e,i,s,r){const a=new pn(t,e,{type:n,depthBuffer:s,stencilBuffer:r,samples:i?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1});let o=null,l=null,c=null;const h=new mn;h.setAttribute("position",new Me([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Me([0,2,0,0,2,0],2));const f=new ju({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),u=new Je(h,f),d=new Jl(-1,1,1,-1,0,1);let _=null,M=null,m=!1,p,v=null,E=[],T=!1;this.setSize=function(w,b){a.setSize(w,b),o!==null&&o.setSize(w,b),l!==null&&l.setSize(w,b);for(let g=0;g<E.length;g++){const y=E[g];y.setSize&&y.setSize(w,b)}},this.setEffects=function(w){E=w,T=E.length>0&&E[0].isRenderPass===!0;const b=a.width,g=a.height;E.length>0&&o===null&&(o=new pn(b,g,{type:an,depthBuffer:!1,stencilBuffer:!1}),l=new pn(b,g,{type:an,depthBuffer:!1,stencilBuffer:!1}));const y=s===!0&&E.some(I=>I.needsDepthTexture===!0);y!==(a.depthTexture!==null)&&(y===!0&&c===null&&(c=new bs(b,g),r===!0&&(c.format=Mi,c.type=Ts)),a.dispose(),a.depthTexture=y?c:null,a.resolveDepthBuffer=y,a.storeMultisampledDepthBuffer=y);for(let I=0;I<E.length;I++){const A=E[I];A.setSize&&A.setSize(b,g),y&&A.needsDepthTexture===!0&&A.setDepthTexture&&A.setDepthTexture(c)}},this.begin=function(w,b){if(m||w.toneMapping===si&&E.length===0)return!1;if(v=b,b!==null){const g=b.width,y=b.height;(a.width!==g||a.height!==y)&&this.setSize(g,y)}return T===!1&&w.setRenderTarget(a),p=w.toneMapping,w.toneMapping=si,!0},this.hasRenderPass=function(){return T},this.end=function(w,b){w.toneMapping=p,m=!0;let g=a,y=o;for(let I=0;I<E.length;I++){const A=E[I];A.enabled!==!1&&(A.render(w,y,g,b),A.needsSwap!==!1&&(g=y,y=y===o?l:o))}if(_!==w.outputColorSpace||M!==w.toneMapping){_=w.outputColorSpace,M=w.toneMapping,f.defines={},Yt.getTransfer(_)===jt&&(f.defines.SRGB_TRANSFER="");const I=ug[M];I&&(f.defines[I]=""),f.needsUpdate=!0}f.uniforms.tDiffuse.value=g.texture,w.setRenderTarget(v),w.render(u,d),v=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),h.dispose(),f.dispose()}}const of=new Ge,lf=new bs(1,1),cf=new $u(1),hf=new Hu,uf=new Ld,ff=new Zu,Kc=[],Zc=[],$c=new Float32Array(16),Jc=new Float32Array(9),Qc=new Float32Array(4);function Cs(n,t,e){const i=n[0];if(i<=0||i>0)return n;const s=t*e;let r=Kc[s];if(r===void 0&&(r=new Float32Array(s),Kc[s]=r),t!==0){i.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,n[a].toArray(r,o)}return r}function Le(n,t){if(n.length!==t.length)return!1;for(let e=0,i=n.length;e<i;e++)if(n[e]!==t[e])return!1;return!0}function Ie(n,t){for(let e=0,i=t.length;e<i;e++)n[e]=t[e]}function Da(n,t){let e=Zc[t];e===void 0&&(e=new Int32Array(t),Zc[t]=e);for(let i=0;i!==t;++i)e[i]=n.allocateTextureUnit();return e}function dg(n,t){const e=this.cache;e[0]!==t&&(n.uniform1f(this.addr,t),e[0]=t)}function pg(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Le(e,t))return;n.uniform2fv(this.addr,t),Ie(e,t)}}function mg(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(n.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Le(e,t))return;n.uniform3fv(this.addr,t),Ie(e,t)}}function gg(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Le(e,t))return;n.uniform4fv(this.addr,t),Ie(e,t)}}function _g(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(Le(e,t))return;n.uniformMatrix2fv(this.addr,!1,t),Ie(e,t)}else{if(Le(e,i))return;Qc.set(i),n.uniformMatrix2fv(this.addr,!1,Qc),Ie(e,i)}}function vg(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(Le(e,t))return;n.uniformMatrix3fv(this.addr,!1,t),Ie(e,t)}else{if(Le(e,i))return;Jc.set(i),n.uniformMatrix3fv(this.addr,!1,Jc),Ie(e,i)}}function xg(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(Le(e,t))return;n.uniformMatrix4fv(this.addr,!1,t),Ie(e,t)}else{if(Le(e,i))return;$c.set(i),n.uniformMatrix4fv(this.addr,!1,$c),Ie(e,i)}}function Mg(n,t){const e=this.cache;e[0]!==t&&(n.uniform1i(this.addr,t),e[0]=t)}function Sg(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Le(e,t))return;n.uniform2iv(this.addr,t),Ie(e,t)}}function Eg(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Le(e,t))return;n.uniform3iv(this.addr,t),Ie(e,t)}}function yg(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Le(e,t))return;n.uniform4iv(this.addr,t),Ie(e,t)}}function Tg(n,t){const e=this.cache;e[0]!==t&&(n.uniform1ui(this.addr,t),e[0]=t)}function bg(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Le(e,t))return;n.uniform2uiv(this.addr,t),Ie(e,t)}}function Ag(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Le(e,t))return;n.uniform3uiv(this.addr,t),Ie(e,t)}}function wg(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Le(e,t))return;n.uniform4uiv(this.addr,t),Ie(e,t)}}function Na(n){return n.version===0&&(n.compareFunction=ku,n.needsUpdate=!0),n}function Rg(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?r=Na(lf):r=of,e.setTexture2D(t||r,s)}function Cg(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture3D(t||uf,s)}function Pg(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_CUBE_SHADOW?r=Na(cf):r=ff,e.setTextureCube(t||r,s)}function Lg(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture2DArray(t||hf,s)}function Ig(n){switch(n){case 5126:return dg;case 35664:return pg;case 35665:return mg;case 35666:return gg;case 35674:return _g;case 35675:return vg;case 35676:return xg;case 5124:case 35670:return Mg;case 35667:case 35671:return Sg;case 35668:case 35672:return Eg;case 35669:case 35673:return yg;case 5125:return Tg;case 36294:return bg;case 36295:return Ag;case 36296:return wg;case 35678:case 36198:case 36298:case 36306:case 35682:return Rg;case 35679:case 36299:case 36307:return Cg;case 35680:case 36300:case 36308:case 36293:return Pg;case 36289:case 36303:case 36311:case 36292:return Lg}}function Dg(n,t){n.uniform1fv(this.addr,t)}function Ng(n,t){const e=Cs(t,this.size,2);n.uniform2fv(this.addr,e)}function Ug(n,t){const e=Cs(t,this.size,3);n.uniform3fv(this.addr,e)}function Fg(n,t){const e=Cs(t,this.size,4);n.uniform4fv(this.addr,e)}function Og(n,t){const e=Cs(t,this.size,4);n.uniformMatrix2fv(this.addr,!1,e)}function Bg(n,t){const e=Cs(t,this.size,9);n.uniformMatrix3fv(this.addr,!1,e)}function kg(n,t){const e=Cs(t,this.size,16);n.uniformMatrix4fv(this.addr,!1,e)}function zg(n,t){n.uniform1iv(this.addr,t)}function Hg(n,t){n.uniform2iv(this.addr,t)}function Gg(n,t){n.uniform3iv(this.addr,t)}function Vg(n,t){n.uniform4iv(this.addr,t)}function Wg(n,t){n.uniform1uiv(this.addr,t)}function Xg(n,t){n.uniform2uiv(this.addr,t)}function qg(n,t){n.uniform3uiv(this.addr,t)}function Yg(n,t){n.uniform4uiv(this.addr,t)}function Kg(n,t,e){const i=this.cache,s=t.length,r=Da(e,s);Le(i,r)||(n.uniform1iv(this.addr,r),Ie(i,r));let a;this.type===n.SAMPLER_2D_SHADOW?a=Na(lf):a=of;for(let o=0;o!==s;++o)e.setTexture2D(t[o]||a,r[o])}function Zg(n,t,e){const i=this.cache,s=t.length,r=Da(e,s);Le(i,r)||(n.uniform1iv(this.addr,r),Ie(i,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||uf,r[a])}function $g(n,t,e){const i=this.cache,s=t.length,r=Da(e,s);Le(i,r)||(n.uniform1iv(this.addr,r),Ie(i,r));let a;this.type===n.SAMPLER_CUBE_SHADOW?a=Na(cf):a=ff;for(let o=0;o!==s;++o)e.setTextureCube(t[o]||a,r[o])}function Jg(n,t,e){const i=this.cache,s=t.length,r=Da(e,s);Le(i,r)||(n.uniform1iv(this.addr,r),Ie(i,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||hf,r[a])}function Qg(n){switch(n){case 5126:return Dg;case 35664:return Ng;case 35665:return Ug;case 35666:return Fg;case 35674:return Og;case 35675:return Bg;case 35676:return kg;case 5124:case 35670:return zg;case 35667:case 35671:return Hg;case 35668:case 35672:return Gg;case 35669:case 35673:return Vg;case 5125:return Wg;case 36294:return Xg;case 36295:return qg;case 36296:return Yg;case 35678:case 36198:case 36298:case 36306:case 35682:return Kg;case 35679:case 36299:case 36307:return Zg;case 35680:case 36300:case 36308:case 36293:return $g;case 36289:case 36303:case 36311:case 36292:return Jg}}class jg{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.setValue=Ig(e.type)}}class t_{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=Qg(e.type)}}class e_{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,i){const s=this.seq;for(let r=0,a=s.length;r!==a;++r){const o=s[r];o.setValue(t,e[o.id],i)}}}const mo=/(\w+)(\])?(\[|\.)?/g;function jc(n,t){n.seq.push(t),n.map[t.id]=t}function n_(n,t,e){const i=n.name,s=i.length;for(mo.lastIndex=0;;){const r=mo.exec(i),a=mo.lastIndex;let o=r[1];const l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){jc(e,c===void 0?new jg(o,n,t):new t_(o,n,t));break}else{let f=e.map[o];f===void 0&&(f=new e_(o),jc(e,f)),e=f}}}class pa{constructor(t,e){this.seq=[],this.map={};const i=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let a=0;a<i;++a){const o=t.getActiveUniform(e,a),l=t.getUniformLocation(e,o.name);n_(o,l,this)}const s=[],r=[];for(const a of this.seq)a.type===t.SAMPLER_2D_SHADOW||a.type===t.SAMPLER_CUBE_SHADOW||a.type===t.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(t,e,i,s){const r=this.map[e];r!==void 0&&r.setValue(t,i,s)}setOptional(t,e,i){const s=e[i];s!==void 0&&this.setValue(t,i,s)}static upload(t,e,i,s){for(let r=0,a=e.length;r!==a;++r){const o=e[r],l=i[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,s)}}static seqWithValue(t,e){const i=[];for(let s=0,r=t.length;s!==r;++s){const a=t[s];a.id in e&&i.push(a)}return i}}function th(n,t,e){const i=n.createShader(t);return n.shaderSource(i,e),n.compileShader(i),i}const i_=37297;let s_=0;function r_(n,t){const e=n.split(`
`),i=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){const o=a+1;i.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return i.join(`
`)}const eh=new zt;function a_(n){Yt._getMatrix(eh,Yt.workingColorSpace,n);const t=`mat3( ${eh.elements.map(e=>e.toFixed(4))} )`;switch(Yt.getTransfer(n)){case Ea:return[t,"LinearTransferOETF"];case jt:return[t,"sRGBTransferOETF"];default:return It("WebGLProgram: Unsupported color space: ",n),[t,"LinearTransferOETF"]}}function nh(n,t,e){const i=n.getShaderParameter(t,n.COMPILE_STATUS),r=(n.getShaderInfoLog(t)||"").trim();if(i&&r==="")return"";const a=/ERROR: 0:(\d+)/.exec(r);if(a){const o=parseInt(a[1]);return e.toUpperCase()+`

`+r+`

`+r_(n.getShaderSource(t),o)}else return r}function o_(n,t){const e=a_(t);return[`vec4 ${n}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}const l_={[Il]:"Linear",[Dl]:"Reinhard",[Nl]:"Cineon",[Pa]:"ACESFilmic",[Fl]:"AgX",[Ol]:"Neutral",[Ul]:"Custom"};function c_(n,t){const e=l_[t];return e===void 0?(It("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+n+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+n+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}const Yr=new H;function h_(){Yt.getLuminanceCoefficients(Yr);const n=Yr.x.toFixed(4),t=Yr.y.toFixed(4),e=Yr.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function u_(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(or).join(`
`)}function f_(n){const t=[];for(const e in n){const i=n[e];i!==!1&&t.push("#define "+e+" "+i)}return t.join(`
`)}function d_(n,t){const e={},i=n.getProgramParameter(t,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){const r=n.getActiveAttrib(t,s),a=r.name;let o=1;r.type===n.FLOAT_MAT2&&(o=2),r.type===n.FLOAT_MAT3&&(o=3),r.type===n.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:n.getAttribLocation(t,a),locationSize:o}}return e}function or(n){return n!==""}function ih(n,t){const e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return n.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function sh(n,t){return n.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const p_=/^[ \t]*#include +<([\w\d./]+)>/gm;function bl(n){return n.replace(p_,m_)}function m_(n,t){const e=Vt[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return bl(e)}const g_=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function rh(n){return n.replace(g_,__)}function __(n,t,e,i){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function ah(n){let t=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?t+=`
#define HIGH_PRECISION`:n.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}const v_={[la]:"SHADOWMAP_TYPE_PCF",[ar]:"SHADOWMAP_TYPE_VSM"};function x_(n){return v_[n.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const M_={[fr]:"ENVMAP_MODE_REFRACTION"};function S_(n){return n.envMap===!1?"ENVMAP_MODE_REFLECTION":M_[n.envMapMode]||"ENVMAP_MODE_REFLECTION"}const E_={[Cu]:"ENVMAP_BLENDING_MULTIPLY",[ad]:"ENVMAP_BLENDING_MIX",[od]:"ENVMAP_BLENDING_ADD"};function y_(n){return n.envMap===!1?"ENVMAP_BLENDING_NONE":E_[n.combine]||"ENVMAP_BLENDING_NONE"}function T_(n,t,e,i){const s=n.getContext(),r=e.defines;let a=e.vertexShader,o=e.fragmentShader;const l=x_(e),c=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=S_(e),f=y_(e),u=u_(e),d=f_(r),_=s.createProgram();let M,m,p=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(M=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d].filter(or).join(`
`),M.length>0&&(M+=`
`),m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d].filter(or).join(`
`),m.length>0&&(m+=`
`)):(M=[ah(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(or).join(`
`),m=[ah(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+f:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==si?"#define TONE_MAPPING":"",e.toneMapping!==si?Vt.tonemapping_pars_fragment:"",e.toneMapping!==si?c_("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Vt.colorspace_pars_fragment,o_("linearToOutputTexel",e.outputColorSpace),h_(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(or).join(`
`)),a=bl(a),a=ih(a,e),a=sh(a,e),o=bl(o),o=ih(o,e),o=sh(o,e),a=rh(a),o=rh(o),e.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,M=[u,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+M,m=["#define varying in",e.glslVersion===vc?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===vc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);const v=p+M+a,E=p+m+o,T=th(s,s.VERTEX_SHADER,v),w=th(s,s.FRAGMENT_SHADER,E);s.attachShader(_,T),s.attachShader(_,w),e.index0AttributeName!==void 0?s.bindAttribLocation(_,0,e.index0AttributeName):e.hasPositionAttribute===!0&&s.bindAttribLocation(_,0,"position"),s.linkProgram(_);function b(A){if(n.debug.checkShaderErrors){const C=s.getProgramInfoLog(_)||"",N=s.getShaderInfoLog(T)||"",U=s.getShaderInfoLog(w)||"",P=C.trim(),B=N.trim(),V=U.trim();let O=!0,tt=!0;if(s.getProgramParameter(_,s.LINK_STATUS)===!1)if(O=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,_,T,w);else{const X=nh(s,T,"vertex"),j=nh(s,w,"fragment");Qt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(_,s.VALIDATE_STATUS)+`

Material Name: `+A.name+`
Material Type: `+A.type+`

Program Info Log: `+P+`
`+X+`
`+j)}else P!==""?It("WebGLProgram: Program Info Log:",P):(B===""||V==="")&&(tt=!1);tt&&(A.diagnostics={runnable:O,programLog:P,vertexShader:{log:B,prefix:M},fragmentShader:{log:V,prefix:m}})}s.deleteShader(T),s.deleteShader(w),g=new pa(s,_),y=d_(s,_)}let g;this.getUniforms=function(){return g===void 0&&b(this),g};let y;this.getAttributes=function(){return y===void 0&&b(this),y};let I=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return I===!1&&(I=s.getProgramParameter(_,i_)),I},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(_),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=s_++,this.cacheKey=t,this.usedTimes=1,this.program=_,this.vertexShader=T,this.fragmentShader=w,this}let b_=0;class A_{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,i){const s=this._getShaderCacheForMaterial(t);return s.has(e)===!1&&(s.add(e),e.usedTimes++),s.has(i)===!1&&(s.add(i),i.usedTimes++),this}remove(t){const e=this.materialCache.get(t);for(const i of e)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const e=this.materialCache;let i=e.get(t);return i===void 0&&(i=new Set,e.set(t,i)),i}_getShaderStage(t){const e=this.shaderCache;let i=e.get(t);return i===void 0&&(i=new w_(t),e.set(t,i)),i}}class w_{constructor(t){this.id=b_++,this.code=t,this.usedTimes=0}}function R_(n){return n===Yi||n===xa||n===Ma}function C_(n,t,e,i,s,r){const a=new Gu,o=new A_,l=new Set,c=[],h=new Map,f=i.logarithmicDepthBuffer,u={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function d(g){return l.add(g),g===0?"uv":`uv${g}`}function _(g,y,I,A,C,N){const U=A.fog,P=C.geometry,B=g.isMeshStandardMaterial||g.isMeshLambertMaterial||g.isMeshPhongMaterial?A.environment:null,V=g.isMeshStandardMaterial||g.isMeshLambertMaterial&&!g.envMap||g.isMeshPhongMaterial&&!g.envMap,O=t.get(g.envMap||B,V),tt=u[g.type];let X=i.precision;g.precision!==null&&(X=i.getMaxPrecision(g.precision),X!==g.precision&&It("WebGLProgram.getParameters:",g.precision,"not supported, using",X,"instead."));const j=P.morphAttributes.position||P.morphAttributes.normal||P.morphAttributes.color,et=j!==void 0?j.length:0;let yt=0;P.morphAttributes.position!==void 0&&(yt=1),P.morphAttributes.normal!==void 0&&(yt=2),P.morphAttributes.color!==void 0&&(yt=3);let Ft,$,gt,Mt;if(tt){const pt=Xn[tt];Ft=pt.vertexShader,$=pt.fragmentShader}else{Ft=g.vertexShader,$=g.fragmentShader;const pt=o.getVertexShaderStage(g),ne=o.getFragmentShaderStage(g);o.update(g,pt,ne),gt=pt.id,Mt=ne.id}const Rt=n.getRenderTarget(),_t=n.state.buffers.depth.getReversed(),Bt=C.isInstancedMesh===!0,Te=C.isBatchedMesh===!0,Pt=!!g.map,ee=!!g.matcap,re=!!O,Wt=re&&O.isPMREMTexture===!0,Be=!!g.aoMap,we=!!g.lightMap,on=!!g.bumpMap&&g.wireframe===!1,me=!!g.normalMap,zn=!!g.displacementMap,De=!!g.emissiveMap,Mn=!!g.metalnessMap,Sn=!!g.roughnessMap,En=g.anisotropy>0,F=g.clearcoat>0,yn=g.diffuseRoughness>0,fe=g.dispersion>0,de=g.retroreflectivity>0,dt=g.iridescence>0,Re=g.sheen>0,Ct=g.transmission>0,Nt=En&&!!g.anisotropyMap,R=F&&!!g.clearcoatMap,x=F&&!!g.clearcoatNormalMap,z=F&&!!g.clearcoatRoughnessMap,it=yn&&!!g.diffuseRoughnessMap,Q=dt&&!!g.iridescenceMap,at=dt&&!!g.iridescenceThicknessMap,ut=Re&&!!g.sheenColorMap,K=Re&&!!g.sheenRoughnessMap,Z=!!g.specularMap,lt=!!g.specularColorMap,L=!!g.specularIntensityMap,J=Ct&&!!g.transmissionMap,Y=Ct&&!!g.thicknessMap,ct=!!g.gradientMap,rt=!!g.alphaMap,ot=g.alphaTest>0,bt=!!g.alphaHash,Gt=!!g.extensions;let st=si;g.toneMapped&&(Rt===null||Rt.isXRRenderTarget===!0)&&(st=n.toneMapping);const At=Wt?O.isCompressedCubeTexture?O.image[0].mipmaps:O.mipmaps:null,Ht={shaderID:tt,shaderType:g.type,shaderName:g.name,vertexShader:Ft,fragmentShader:$,defines:g.defines,customVertexShaderID:gt,customFragmentShaderID:Mt,isRawShaderMaterial:g.isRawShaderMaterial===!0,glslVersion:g.glslVersion,precision:X,batching:Te,batchingColor:Te&&C._colorsTexture!==null,instancing:Bt,instancingColor:Bt&&C.instanceColor!==null,instancingMorph:Bt&&C.morphTexture!==null,outputColorSpace:Rt===null?n.outputColorSpace:Rt.isXRRenderTarget===!0?Rt.texture.colorSpace:Yt.workingColorSpace,alphaToCoverage:!!g.alphaToCoverage,map:Pt,matcap:ee,envMap:re,envMapMode:re&&O.mapping,envMapPMREM:Wt,envMapMaxLod:Wt?At.length-1:null,envMapSize:Wt?At[0].width:null,aoMap:Be,lightMap:we,bumpMap:on,normalMap:me,displacementMap:zn,emissiveMap:De,normalMapObjectSpace:me&&g.normalMapType===hd,normalMapTangentSpace:me&&g.normalMapType===El,packedNormalMap:me&&g.normalMapType===El&&R_(g.normalMap.format),metalnessMap:Mn,roughnessMap:Sn,anisotropy:En,anisotropyMap:Nt,clearcoat:F,clearcoatMap:R,clearcoatNormalMap:x,clearcoatRoughnessMap:z,diffuseRoughness:yn,diffuseRoughnessMap:it,dispersion:fe,retroreflection:de,iridescence:dt,iridescenceMap:Q,iridescenceThicknessMap:at,sheen:Re,sheenColorMap:ut,sheenRoughnessMap:K,specularMap:Z,specularColorMap:lt,specularIntensityMap:L,transmission:Ct,transmissionMap:J,thicknessMap:Y,gradientMap:ct,opaque:g.transparent===!1&&g.blending===cr&&g.alphaToCoverage===!1,alphaMap:rt,alphaTest:ot,alphaHash:bt,combine:g.combine,mapUv:Pt&&d(g.map.channel),aoMapUv:Be&&d(g.aoMap.channel),lightMapUv:we&&d(g.lightMap.channel),bumpMapUv:on&&d(g.bumpMap.channel),normalMapUv:me&&d(g.normalMap.channel),displacementMapUv:zn&&d(g.displacementMap.channel),emissiveMapUv:De&&d(g.emissiveMap.channel),metalnessMapUv:Mn&&d(g.metalnessMap.channel),roughnessMapUv:Sn&&d(g.roughnessMap.channel),anisotropyMapUv:Nt&&d(g.anisotropyMap.channel),clearcoatMapUv:R&&d(g.clearcoatMap.channel),clearcoatNormalMapUv:x&&d(g.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:z&&d(g.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:it&&d(g.diffuseRoughnessMap.channel),iridescenceMapUv:Q&&d(g.iridescenceMap.channel),iridescenceThicknessMapUv:at&&d(g.iridescenceThicknessMap.channel),sheenColorMapUv:ut&&d(g.sheenColorMap.channel),sheenRoughnessMapUv:K&&d(g.sheenRoughnessMap.channel),specularMapUv:Z&&d(g.specularMap.channel),specularColorMapUv:lt&&d(g.specularColorMap.channel),specularIntensityMapUv:L&&d(g.specularIntensityMap.channel),transmissionMapUv:J&&d(g.transmissionMap.channel),thicknessMapUv:Y&&d(g.thicknessMap.channel),alphaMapUv:rt&&d(g.alphaMap.channel),vertexTangents:!!P.attributes.tangent&&(me||En),vertexNormals:!!P.attributes.normal,vertexColors:g.vertexColors,vertexAlphas:g.vertexColors===!0&&!!P.attributes.color&&P.attributes.color.itemSize===4,pointsUvs:C.isPoints===!0&&!!P.attributes.uv&&(Pt||rt),fog:!!U,useFog:g.fog===!0,fogExp2:!!U&&U.isFogExp2,flatShading:g.wireframe===!1&&(g.flatShading===!0||P.attributes.normal===void 0&&me===!1&&(g.isMeshLambertMaterial||g.isMeshPhongMaterial||g.isMeshStandardMaterial||g.isMeshPhysicalMaterial)),sizeAttenuation:g.sizeAttenuation===!0,logarithmicDepthBuffer:f,reversedDepthBuffer:_t,skinning:C.isSkinnedMesh===!0,hasPositionAttribute:P.attributes.position!==void 0,morphTargets:P.morphAttributes.position!==void 0,morphNormals:P.morphAttributes.normal!==void 0,morphColors:P.morphAttributes.color!==void 0,morphTargetsCount:et,morphTextureStride:yt,numSunLights:y.sun.length,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numSunLightShadows:y.sunShadowMap.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numLightProbeGrids:N.filter(pt=>pt.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:g.dithering,shadowMapEnabled:n.shadowMap.enabled&&I.length>0,shadowMapType:n.shadowMap.type,toneMapping:st,decodeVideoTexture:Pt&&g.map.isVideoTexture===!0&&Yt.getTransfer(g.map.colorSpace)===jt,decodeVideoTextureEmissive:De&&g.emissiveMap.isVideoTexture===!0&&Yt.getTransfer(g.emissiveMap.colorSpace)===jt,premultipliedAlpha:g.premultipliedAlpha,doubleSided:g.side===qn,flipSided:g.side===rn,useDepthPacking:g.depthPacking>=0,depthPacking:g.depthPacking||0,index0AttributeName:g.index0AttributeName,extensionClipCullDistance:Gt&&g.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Gt&&g.extensions.multiDraw===!0||Te)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:g.customProgramCacheKey()};return Ht.vertexUv1s=l.has(1),Ht.vertexUv2s=l.has(2),Ht.vertexUv3s=l.has(3),l.clear(),Ht}function M(g){const y=[];if(g.shaderID?y.push(g.shaderID):(y.push(g.customVertexShaderID),y.push(g.customFragmentShaderID)),g.defines!==void 0)for(const I in g.defines)y.push(I),y.push(g.defines[I]);return g.isRawShaderMaterial===!1&&(m(y,g),p(y,g),y.push(n.outputColorSpace)),y.push(g.customProgramCacheKey),y.join()}function m(g,y){g.push(y.precision),g.push(y.outputColorSpace),g.push(y.envMapMode),g.push(y.envMapPMREM),g.push(y.envMapMaxLod),g.push(y.envMapSize),g.push(y.mapUv),g.push(y.alphaMapUv),g.push(y.lightMapUv),g.push(y.aoMapUv),g.push(y.bumpMapUv),g.push(y.normalMapUv),g.push(y.displacementMapUv),g.push(y.emissiveMapUv),g.push(y.metalnessMapUv),g.push(y.roughnessMapUv),g.push(y.anisotropyMapUv),g.push(y.clearcoatMapUv),g.push(y.clearcoatNormalMapUv),g.push(y.clearcoatRoughnessMapUv),g.push(y.diffuseRoughnessMapUv),g.push(y.iridescenceMapUv),g.push(y.iridescenceThicknessMapUv),g.push(y.sheenColorMapUv),g.push(y.sheenRoughnessMapUv),g.push(y.specularMapUv),g.push(y.specularColorMapUv),g.push(y.specularIntensityMapUv),g.push(y.transmissionMapUv),g.push(y.thicknessMapUv),g.push(y.combine),g.push(y.fogExp2),g.push(y.sizeAttenuation),g.push(y.morphTargetsCount),g.push(y.numSunLights),g.push(y.numDirLights),g.push(y.numPointLights),g.push(y.numSpotLights),g.push(y.numSpotLightMaps),g.push(y.numHemiLights),g.push(y.numRectAreaLights),g.push(y.numSunLightShadows),g.push(y.numDirLightShadows),g.push(y.numPointLightShadows),g.push(y.numSpotLightShadows),g.push(y.numSpotLightShadowsWithMaps),g.push(y.numLightProbes),g.push(y.numLightProbeGrids),g.push(y.shadowMapType),g.push(y.toneMapping),g.push(y.numClippingPlanes),g.push(y.numClipIntersection),g.push(y.depthPacking)}function p(g,y){a.disableAll(),y.instancing&&a.enable(0),y.instancingColor&&a.enable(1),y.instancingMorph&&a.enable(2),y.matcap&&a.enable(3),y.envMap&&a.enable(4),y.normalMapObjectSpace&&a.enable(5),y.normalMapTangentSpace&&a.enable(6),y.clearcoat&&a.enable(7),y.iridescence&&a.enable(8),y.alphaTest&&a.enable(9),y.vertexColors&&a.enable(10),y.vertexAlphas&&a.enable(11),y.vertexUv1s&&a.enable(12),y.vertexUv2s&&a.enable(13),y.vertexUv3s&&a.enable(14),y.vertexTangents&&a.enable(15),y.anisotropy&&a.enable(16),y.alphaHash&&a.enable(17),y.batching&&a.enable(18),y.dispersion&&a.enable(19),y.retroreflection&&a.enable(24),y.diffuseRoughness&&a.enable(25),y.batchingColor&&a.enable(20),y.gradientMap&&a.enable(21),y.packedNormalMap&&a.enable(22),y.vertexNormals&&a.enable(23),g.push(a.mask),a.disableAll(),y.fog&&a.enable(0),y.useFog&&a.enable(1),y.flatShading&&a.enable(2),y.logarithmicDepthBuffer&&a.enable(3),y.reversedDepthBuffer&&a.enable(4),y.skinning&&a.enable(5),y.morphTargets&&a.enable(6),y.morphNormals&&a.enable(7),y.morphColors&&a.enable(8),y.premultipliedAlpha&&a.enable(9),y.shadowMapEnabled&&a.enable(10),y.doubleSided&&a.enable(11),y.flipSided&&a.enable(12),y.useDepthPacking&&a.enable(13),y.dithering&&a.enable(14),y.transmission&&a.enable(15),y.sheen&&a.enable(16),y.opaque&&a.enable(17),y.pointsUvs&&a.enable(18),y.decodeVideoTexture&&a.enable(19),y.decodeVideoTextureEmissive&&a.enable(20),y.alphaToCoverage&&a.enable(21),y.numLightProbeGrids>0&&a.enable(22),y.hasPositionAttribute&&a.enable(23),g.push(a.mask)}function v(g){const y=u[g.type];let I;if(y){const A=Xn[y];I=gr.clone(A.uniforms)}else I=g.uniforms;return I}function E(g,y){let I=h.get(y);return I!==void 0?++I.usedTimes:(I=new T_(n,y,g,s),c.push(I),h.set(y,I)),I}function T(g){if(--g.usedTimes===0){const y=c.indexOf(g);c[y]=c[c.length-1],c.pop(),h.delete(g.cacheKey),g.destroy()}}function w(g){o.remove(g)}function b(){o.dispose()}return{getParameters:_,getProgramCacheKey:M,getUniforms:v,acquireProgram:E,releaseProgram:T,releaseShaderCache:w,programs:c,dispose:b}}function P_(){let n=new WeakMap;function t(a){return n.has(a)}function e(a){let o=n.get(a);return o===void 0&&(o={},n.set(a,o)),o}function i(a){n.delete(a)}function s(a,o,l){n.get(a)[o]=l}function r(){n=new WeakMap}return{has:t,get:e,remove:i,update:s,dispose:r}}function L_(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.material.id!==t.material.id?n.material.id-t.material.id:n.materialVariant!==t.materialVariant?n.materialVariant-t.materialVariant:n.z!==t.z?n.z-t.z:n.id-t.id}function oh(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.z!==t.z?t.z-n.z:n.id-t.id}function lh(){const n=[];let t=0;const e=[],i=[],s=[];function r(){t=0,e.length=0,i.length=0,s.length=0}function a(u){let d=0;return u.isInstancedMesh&&(d+=2),u.isSkinnedMesh&&(d+=1),d}function o(u,d,_,M,m,p){let v=n[t];return v===void 0?(v={id:u.id,object:u,geometry:d,material:_,materialVariant:a(u),groupOrder:M,renderOrder:u.renderOrder,z:m,group:p},n[t]=v):(v.id=u.id,v.object=u,v.geometry=d,v.material=_,v.materialVariant=a(u),v.groupOrder=M,v.renderOrder=u.renderOrder,v.z=m,v.group=p),t++,v}function l(u,d,_,M,m,p,v){v.reversedDepth===!0&&(m=-m);const E=o(u,d,_,M,m,p);_.transmission>0?i.push(E):_.transparent===!0?s.push(E):e.push(E)}function c(u,d,_,M,m,p){const v=o(u,d,_,M,m,p);_.transmission>0?i.unshift(v):_.transparent===!0?s.unshift(v):e.unshift(v)}function h(u,d){e.length>1&&e.sort(u||L_),i.length>1&&i.sort(d||oh),s.length>1&&s.sort(d||oh)}function f(){for(let u=t,d=n.length;u<d;u++){const _=n[u];if(_.id===null)break;_.id=null,_.object=null,_.geometry=null,_.material=null,_.group=null}}return{opaque:e,transmissive:i,transparent:s,init:r,push:l,unshift:c,finish:f,sort:h}}function I_(){let n=new WeakMap;function t(i,s){const r=n.get(i);let a;return r===void 0?(a=new lh,n.set(i,[a])):s>=r.length?(a=new lh,r.push(a)):a=r[s],a}function e(){n=new WeakMap}return{get:t,dispose:e}}function D_(){const n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new H,color:new Lt};break;case"SpotLight":e={position:new H,direction:new H,color:new Lt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new H,color:new Lt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new H,skyColor:new Lt,groundColor:new Lt};break;case"RectAreaLight":e={color:new Lt,position:new H,halfWidth:new H,halfHeight:new H};break}return n[t.id]=e,e}}}function N_(){const n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Dt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Dt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Dt,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[t.id]=e,e}}}let U_=0;function F_(n,t){return(t.castShadow?2:0)-(n.castShadow?2:0)+(t.map?1:0)-(n.map?1:0)}function O_(n){const t=new D_,e=N_(),i={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)i.probe.push(new H);const s=new H,r=new se,a=new se;function o(c){let h=0,f=0,u=0;for(let N=0;N<9;N++)i.probe[N].set(0,0,0);let d=0,_=0,M=0,m=0,p=0,v=0,E=0,T=0,w=0,b=0,g=0,y=0,I=0,A=0;c.sort(F_);for(let N=0,U=c.length;N<U;N++){const P=c[N],B=P.color,V=P.intensity,O=P.distance;let tt=null;if(P.shadow&&P.shadow.map&&(P.shadow.map.texture.format===Yi?tt=P.shadow.map.texture:tt=P.shadow.map.depthTexture||P.shadow.map.texture),P.isAmbientLight)h+=B.r*V,f+=B.g*V,u+=B.b*V;else if(P.isLightProbe){for(let X=0;X<9;X++)i.probe[X].addScaledVector(P.sh.coefficients[X],V);A++}else if(P.isSunLight){const X=t.get(P);if(X.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){const j=P.shadow,et=e.get(P);et.shadowIntensity=j.intensity,et.shadowBias=j.bias,et.shadowNormalBias=j.normalBias,et.shadowRadius=j.radius,et.shadowMapSize.copy(j.mapSize).multiply(j.getFrameExtents()),i.sunShadow[_]=et,i.sunShadowMap[_]=tt;const yt=j.getViewportCount();for(let Ft=0;Ft<yt;Ft++)i.sunShadowMatrix[M+Ft]=j.getMatrix(Ft),i.sunShadowCascade[M+Ft]=j._cascadeData[Ft];M+=yt,_++}i.sun[d]=X,d++}else if(P.isDirectionalLight){const X=t.get(P);if(X.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){const j=P.shadow,et=e.get(P);et.shadowIntensity=j.intensity,et.shadowBias=j.bias,et.shadowNormalBias=j.normalBias,et.shadowRadius=j.radius,et.shadowMapSize=j.mapSize,i.directionalShadow[m]=et,i.directionalShadowMap[m]=tt,i.directionalShadowMatrix[m]=P.shadow.matrix,w++}i.directional[m]=X,m++}else if(P.isSpotLight){const X=t.get(P);X.position.setFromMatrixPosition(P.matrixWorld),X.color.copy(B).multiplyScalar(V),X.distance=O,X.coneCos=Math.cos(P.angle),X.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),X.decay=P.decay,i.spot[v]=X;const j=P.shadow;if(P.map&&(i.spotLightMap[y]=P.map,y++,j.updateMatrices(P),P.castShadow&&I++),i.spotLightMatrix[v]=j.matrix,P.castShadow){const et=e.get(P);et.shadowIntensity=j.intensity,et.shadowBias=j.bias,et.shadowNormalBias=j.normalBias,et.shadowRadius=j.radius,et.shadowMapSize=j.mapSize,i.spotShadow[v]=et,i.spotShadowMap[v]=tt,g++}v++}else if(P.isRectAreaLight){const X=t.get(P);X.color.copy(B).multiplyScalar(V),X.halfWidth.set(P.width*.5,0,0),X.halfHeight.set(0,P.height*.5,0),i.rectArea[E]=X,E++}else if(P.isPointLight){const X=t.get(P);if(X.color.copy(P.color).multiplyScalar(P.intensity),X.distance=P.distance,X.decay=P.decay,P.castShadow){const j=P.shadow,et=e.get(P);et.shadowIntensity=j.intensity,et.shadowBias=j.bias,et.shadowNormalBias=j.normalBias,et.shadowRadius=j.radius,et.shadowMapSize=j.mapSize,et.shadowCameraNear=j.camera.near,et.shadowCameraFar=j.camera.far,i.pointShadow[p]=et,i.pointShadowMap[p]=tt,i.pointShadowMatrix[p]=P.shadow.matrix,b++}i.point[p]=X,p++}else if(P.isHemisphereLight){const X=t.get(P);X.skyColor.copy(P.color).multiplyScalar(V),X.groundColor.copy(P.groundColor).multiplyScalar(V),i.hemi[T]=X,T++}}E>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=mt.LTC_FLOAT_1,i.rectAreaLTC2=mt.LTC_FLOAT_2):(i.rectAreaLTC1=mt.LTC_HALF_1,i.rectAreaLTC2=mt.LTC_HALF_2)),i.ambient[0]=h,i.ambient[1]=f,i.ambient[2]=u;const C=i.hash;(C.sunLength!==d||C.directionalLength!==m||C.pointLength!==p||C.spotLength!==v||C.rectAreaLength!==E||C.hemiLength!==T||C.numSunShadows!==_||C.numDirectionalShadows!==w||C.numPointShadows!==b||C.numSpotShadows!==g||C.numSpotMaps!==y||C.numLightProbes!==A)&&(i.sun.length=d,i.directional.length=m,i.spot.length=v,i.rectArea.length=E,i.point.length=p,i.hemi.length=T,i.sunShadow.length=_,i.sunShadowMap.length=_,i.sunShadowMatrix.length=M,i.sunShadowCascade.length=M,i.directionalShadow.length=w,i.directionalShadowMap.length=w,i.directionalShadowMatrix.length=w,i.pointShadow.length=b,i.pointShadowMap.length=b,i.pointShadowMatrix.length=b,i.spotShadow.length=g,i.spotShadowMap.length=g,i.spotLightMatrix.length=g+y-I,i.spotLightMap.length=y,i.numSpotLightShadowsWithMaps=I,i.numLightProbes=A,C.sunLength=d,C.directionalLength=m,C.pointLength=p,C.spotLength=v,C.rectAreaLength=E,C.hemiLength=T,C.numSunShadows=_,C.numDirectionalShadows=w,C.numPointShadows=b,C.numSpotShadows=g,C.numSpotMaps=y,C.numLightProbes=A,i.version=U_++)}function l(c,h){let f=0,u=0,d=0,_=0,M=0,m=0;const p=h.matrixWorldInverse;for(let v=0,E=c.length;v<E;v++){const T=c[v];if(T.isSunLight){const w=i.sun[f];w.direction.setFromMatrixPosition(T.matrixWorld),w.direction.transformDirection(p),f++}else if(T.isDirectionalLight){const w=i.directional[u];w.direction.setFromMatrixPosition(T.matrixWorld),s.setFromMatrixPosition(T.target.matrixWorld),w.direction.sub(s),w.direction.transformDirection(p),u++}else if(T.isSpotLight){const w=i.spot[_];w.position.setFromMatrixPosition(T.matrixWorld),w.position.applyMatrix4(p),w.direction.setFromMatrixPosition(T.matrixWorld),s.setFromMatrixPosition(T.target.matrixWorld),w.direction.sub(s),w.direction.transformDirection(p),_++}else if(T.isRectAreaLight){const w=i.rectArea[M];w.position.setFromMatrixPosition(T.matrixWorld),w.position.applyMatrix4(p),a.identity(),r.copy(T.matrixWorld),r.premultiply(p),a.extractRotation(r),w.halfWidth.set(T.width*.5,0,0),w.halfHeight.set(0,T.height*.5,0),w.halfWidth.applyMatrix4(a),w.halfHeight.applyMatrix4(a),M++}else if(T.isPointLight){const w=i.point[d];w.position.setFromMatrixPosition(T.matrixWorld),w.position.applyMatrix4(p),d++}else if(T.isHemisphereLight){const w=i.hemi[m];w.direction.setFromMatrixPosition(T.matrixWorld),w.direction.transformDirection(p),m++}}}return{setup:o,setupView:l,state:i}}function ch(n){const t=new O_(n),e=[],i=[],s=[];function r(f){h.camera=f,e.length=0,i.length=0,s.length=0}function a(f){f.isLightProbeGrid?s.push(f):e.push(f)}function o(f){i.push(f)}function l(){t.setup(e),s.sort((f,u)=>f.priority-u.priority||f.id-u.id)}function c(f){t.setupView(e,f)}const h={lightsArray:e,shadowsArray:i,lightProbeGridArray:s,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function B_(n){let t=new WeakMap;function e(s,r=0){const a=t.get(s);let o;return a===void 0?(o=new ch(n),t.set(s,[o])):r>=a.length?(o=new ch(n),a.push(o)):o=a[r],o}function i(){t=new WeakMap}return{get:e,dispose:i}}const k_=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,z_=`uniform sampler2D shadow_pass;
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
}`,H_=[new H(1,0,0),new H(-1,0,0),new H(0,1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1)],G_=[new H(0,-1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1),new H(0,-1,0),new H(0,-1,0)],hh=new se,Gs=new H,go=new H;function V_(n,t,e){let i=new mr;const s=new Dt,r=new Dt,a=new ye,o=new jd,l=new tp,c={},h=e.maxTextureSize,f={[qi]:rn,[rn]:qi,[qn]:qn},u=new nn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Dt},radius:{value:4}},vertexShader:k_,fragmentShader:z_}),d=u.clone();d.defines.HORIZONTAL_PASS=1;const _=new mn;_.setAttribute("position",new ai(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const M=new Je(_,u),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=la;let p=this.type;this.render=function(b,g,y){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||b.length===0)return;this.type===Au&&(It("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=la);const I=n.getRenderTarget(),A=n.getActiveCubeFace(),C=n.getActiveMipmapLevel(),N=n.state;N.setBlending(Wi),N.buffers.depth.getReversed()===!0?N.buffers.color.setClear(0,0,0,0):N.buffers.color.setClear(1,1,1,1),N.buffers.depth.setTest(!0),N.setScissorTest(!1);const U=p!==this.type;U&&g.traverse(function(P){P.material&&(Array.isArray(P.material)?P.material.forEach(B=>B.needsUpdate=!0):P.material.needsUpdate=!0)});for(let P=0,B=b.length;P<B;P++){const V=b[P],O=V.shadow;if(O===void 0){It("WebGLShadowMap:",V,"has no shadow.");continue}if(O.autoUpdate===!1&&O.needsUpdate===!1)continue;s.copy(O.mapSize);const tt=O.getFrameExtents();s.multiply(tt),r.copy(O.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/tt.x),s.x=r.x*tt.x,O.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/tt.y),s.y=r.y*tt.y,O.mapSize.y=r.y));const X=n.state.buffers.depth.getReversed();if(O.camera._reversedDepth=X,O.map===null||U===!0){if(O.map!==null&&(O.map.depthTexture!==null&&(O.map.depthTexture.dispose(),O.map.depthTexture=null),O.map.dispose()),this.type===ar){if(V.isPointLight){It("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}O.map=new pn(s.x,s.y,{format:Yi,type:an,minFilter:Oe,magFilter:Oe,generateMipmaps:!1}),O.map.texture.name=V.name+".shadowMap",O.map.depthTexture=new bs(s.x,s.y,Nn),O.map.depthTexture.name=V.name+".shadowMapDepth",O.map.depthTexture.format=yi,O.map.depthTexture.compareFunction=null,O.map.depthTexture.minFilter=He,O.map.depthTexture.magFilter=He}else V.isPointLight?(O.map=new Ia(s.x),O.map.depthTexture=new $u(s.x,Kn)):(O.map=new pn(s.x,s.y),O.map.depthTexture=new bs(s.x,s.y,Kn)),O.map.depthTexture.name=V.name+".shadowMap",O.map.depthTexture.format=yi,this.type===la?(O.map.depthTexture.compareFunction=X?Bu:Ou,O.map.depthTexture.minFilter=Oe,O.map.depthTexture.magFilter=Oe):(O.map.depthTexture.compareFunction=null,O.map.depthTexture.minFilter=He,O.map.depthTexture.magFilter=He);O.camera.updateProjectionMatrix()}O.map.isWebGLCubeRenderTarget!==!0&&(O.map.width!==s.x||O.map.height!==s.y)&&O.map.setSize(s.x,s.y);const j=O.map.isWebGLCubeRenderTarget?6:O.getViewportCount();V.isPointLight!==!0&&O.updateMatrices(V,y);const et=(O.camera.layers.mask&4294967294)!==0?O.camera.layers:y.layers;for(let yt=0;yt<j;yt++){const Ft=O.getCamera(yt);if(V.isPointLight){const $=O.camera,gt=O.matrix,Mt=V.distance||$.far;Mt!==$.far&&($.far=Mt,$.updateProjectionMatrix()),Gs.setFromMatrixPosition(V.matrixWorld),$.position.copy(Gs),go.copy($.position),go.add(H_[yt]),$.up.copy(G_[yt]),$.lookAt(go),$.updateMatrixWorld(),gt.makeTranslation(-Gs.x,-Gs.y,-Gs.z),hh.multiplyMatrices($.projectionMatrix,$.matrixWorldInverse),O._frustum.setFromProjectionMatrix(hh,$.coordinateSystem,$.reversedDepth)}if(O.map.isWebGLCubeRenderTarget)n.setRenderTarget(O.map,yt),n.clear();else{yt===0&&(n.setRenderTarget(O.map),n.clear());const $=O.getViewport(yt);a.set(r.x*$.x,r.y*$.y,r.x*$.z,r.y*$.w),N.viewport(a)}i=O.getFrustum(yt),T(g,y,Ft,V,et,this.type)}O.isPointLightShadow!==!0&&this.type===ar&&v(O,y),O.needsUpdate=!1}p=this.type,m.needsUpdate=!1,n.setRenderTarget(I,A,C)};function v(b,g){const y=t.update(M);u.defines.VSM_SAMPLES!==b.blurSamples&&(u.defines.VSM_SAMPLES=b.blurSamples,d.defines.VSM_SAMPLES=b.blurSamples,u.needsUpdate=!0,d.needsUpdate=!0),b.mapPass===null?b.mapPass=new pn(s.x,s.y,{format:Yi,type:an}):(b.mapPass.width!==b.map.width||b.mapPass.height!==b.map.height)&&b.mapPass.setSize(b.map.width,b.map.height),u.uniforms.shadow_pass.value=b.map.depthTexture,u.uniforms.resolution.value.set(b.map.width,b.map.height),u.uniforms.radius.value=b.radius,n.setRenderTarget(b.mapPass),n.clear(),n.renderBufferDirect(g,null,y,u,M,null),d.uniforms.shadow_pass.value=b.mapPass.texture,d.uniforms.resolution.value.set(b.map.width,b.map.height),d.uniforms.radius.value=b.radius,n.setRenderTarget(b.map),n.clear(),n.renderBufferDirect(g,null,y,d,M,null)}function E(b,g,y,I){let A=null;const C=y.isPointLight===!0?b.customDistanceMaterial:b.customDepthMaterial;if(C!==void 0)A=C;else if(A=y.isPointLight===!0?l:o,n.localClippingEnabled&&g.clipShadows===!0&&Array.isArray(g.clippingPlanes)&&g.clippingPlanes.length!==0||g.displacementMap&&g.displacementScale!==0||g.alphaMap&&g.alphaTest>0||g.map&&g.alphaTest>0||g.alphaToCoverage===!0){const N=A.uuid,U=g.uuid;let P=c[N];P===void 0&&(P={},c[N]=P);let B=P[U];B===void 0&&(B=A.clone(),P[U]=B,g.addEventListener("dispose",w)),A=B}if(A.visible=g.visible,A.wireframe=g.wireframe,I===ar?A.side=g.shadowSide!==null?g.shadowSide:g.side:A.side=g.shadowSide!==null?g.shadowSide:f[g.side],A.alphaMap=g.alphaMap,A.alphaTest=g.alphaToCoverage===!0?.5:g.alphaTest,A.map=g.map,A.clipShadows=g.clipShadows,A.clippingPlanes=g.clippingPlanes,A.clipIntersection=g.clipIntersection,A.displacementMap=g.displacementMap,A.displacementScale=g.displacementScale,A.displacementBias=g.displacementBias,A.wireframeLinewidth=g.wireframeLinewidth,A.linewidth=g.linewidth,y.isPointLight===!0&&A.isMeshDistanceMaterial===!0){const N=n.properties.get(A);N.light=y}return A}function T(b,g,y,I,A,C){if(b.visible===!1)return;if(b.layers.test(A)&&(b.isMesh||b.isLine||b.isPoints)&&(b.castShadow||b.receiveShadow&&C===ar)&&(!b.frustumCulled||b.intersectsFrustum(i))){b.modelViewMatrix.multiplyMatrices(y.matrixWorldInverse,b.matrixWorld);const P=t.update(b),B=b.material;if(Array.isArray(B)){const V=P.groups;for(let O=0,tt=V.length;O<tt;O++){const X=V[O],j=B[X.materialIndex];if(j&&j.visible){const et=E(b,j,I,C);b.onBeforeShadow(n,b,g,y,P,et,X),n.renderBufferDirect(y,null,P,et,b,X),b.onAfterShadow(n,b,g,y,P,et,X)}}}else if(B.visible){const V=E(b,B,I,C);b.onBeforeShadow(n,b,g,y,P,V,null),n.renderBufferDirect(y,null,P,V,b,null),b.onAfterShadow(n,b,g,y,P,V,null)}}const U=b.children;for(let P=0,B=U.length;P<B;P++)T(U[P],g,y,I,A,C)}function w(b){b.target.removeEventListener("dispose",w);for(const y in c){const I=c[y],A=b.target.uuid;A in I&&(I[A].dispose(),delete I[A])}}}function W_(n,t){function e(){let L=!1;const J=new ye;let Y=null;const ct=new ye(0,0,0,0);return{setMask:function(rt){Y!==rt&&!L&&(n.colorMask(rt,rt,rt,rt),Y=rt)},setLocked:function(rt){L=rt},setClear:function(rt,ot,bt,Gt,st){st===!0&&(rt*=Gt,ot*=Gt,bt*=Gt),J.set(rt,ot,bt,Gt),ct.equals(J)===!1&&(n.clearColor(rt,ot,bt,Gt),ct.copy(J))},reset:function(){L=!1,Y=null,ct.set(-1,0,0,0)}}}function i(){let L=!1,J=!1,Y=null,ct=null,rt=null;return{setReversed:function(ot){if(J!==ot){const bt=t.get("EXT_clip_control");ot?bt.clipControlEXT(bt.LOWER_LEFT_EXT,bt.ZERO_TO_ONE_EXT):bt.clipControlEXT(bt.LOWER_LEFT_EXT,bt.NEGATIVE_ONE_TO_ONE_EXT),J=ot;const Gt=rt;rt=null,this.setClear(Gt)}},getReversed:function(){return J},setTest:function(ot){ot?_t(n.DEPTH_TEST):Bt(n.DEPTH_TEST)},setMask:function(ot){Y!==ot&&!L&&(n.depthMask(ot),Y=ot)},setFunc:function(ot){if(J&&(ot=Sd[ot]),ct!==ot){switch(ot){case Bo:n.depthFunc(n.NEVER);break;case ko:n.depthFunc(n.ALWAYS);break;case zo:n.depthFunc(n.LESS);break;case ur:n.depthFunc(n.LEQUAL);break;case Ho:n.depthFunc(n.EQUAL);break;case Go:n.depthFunc(n.GEQUAL);break;case Vo:n.depthFunc(n.GREATER);break;case Wo:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}ct=ot}},setLocked:function(ot){L=ot},setClear:function(ot){rt!==ot&&(rt=ot,J&&(ot=1-ot),n.clearDepth(ot))},reset:function(){L=!1,Y=null,ct=null,rt=null,J=!1}}}function s(){let L=!1,J=null,Y=null,ct=null,rt=null,ot=null,bt=null,Gt=null,st=null;return{setTest:function(At){L||(At?_t(n.STENCIL_TEST):Bt(n.STENCIL_TEST))},setMask:function(At){J!==At&&!L&&(n.stencilMask(At),J=At)},setFunc:function(At,Ht,pt){(Y!==At||ct!==Ht||rt!==pt)&&(n.stencilFunc(At,Ht,pt),Y=At,ct=Ht,rt=pt)},setOp:function(At,Ht,pt){(ot!==At||bt!==Ht||Gt!==pt)&&(n.stencilOp(At,Ht,pt),ot=At,bt=Ht,Gt=pt)},setLocked:function(At){L=At},setClear:function(At){st!==At&&(n.clearStencil(At),st=At)},reset:function(){L=!1,J=null,Y=null,ct=null,rt=null,ot=null,bt=null,Gt=null,st=null}}}const r=new e,a=new i,o=new s;let l={};const c=new WeakMap;let h={},f={},u={},d=new WeakMap,_=[],M=null,m=!1,p=null,v=null,E=null,T=null,w=null,b=null,g=null,y=new Lt(0,0,0),I=0,A=!1,C=null,N=null,U=null,P=null,B=null;const V=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let O=!1,tt=0;const X=n.getParameter(n.VERSION);X.indexOf("WebGL")!==-1?(tt=parseFloat(/^WebGL (\d)/.exec(X)[1]),O=tt>=1):X.indexOf("OpenGL ES")!==-1&&(tt=parseFloat(/^OpenGL ES (\d)/.exec(X)[1]),O=tt>=2);let j=null,et={};const yt=n.getParameter(n.SCISSOR_BOX),Ft=n.getParameter(n.VIEWPORT),$=new ye().fromArray(yt),gt=new ye().fromArray(Ft);function Mt(L,J,Y,ct){const rt=new Uint8Array(4),ot=n.createTexture();n.bindTexture(L,ot),n.texParameteri(L,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(L,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let bt=0;bt<Y;bt++)L===n.TEXTURE_3D||L===n.TEXTURE_2D_ARRAY?n.texImage3D(J,0,n.RGBA,1,1,ct,0,n.RGBA,n.UNSIGNED_BYTE,rt):n.texImage2D(J+bt,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,rt);return ot}const Rt={};Rt[n.TEXTURE_2D]=Mt(n.TEXTURE_2D,n.TEXTURE_2D,1),Rt[n.TEXTURE_CUBE_MAP]=Mt(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),Rt[n.TEXTURE_2D_ARRAY]=Mt(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),Rt[n.TEXTURE_3D]=Mt(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),_t(n.DEPTH_TEST),a.setFunc(ur),on(!1),me(mc),_t(n.CULL_FACE),Be(Wi);function _t(L){h[L]!==!0&&(n.enable(L),h[L]=!0)}function Bt(L){h[L]!==!1&&(n.disable(L),h[L]=!1)}function Te(L,J){return u[L]!==J?(n.bindFramebuffer(L,J),u[L]=J,L===n.DRAW_FRAMEBUFFER&&(u[n.FRAMEBUFFER]=J),L===n.FRAMEBUFFER&&(u[n.DRAW_FRAMEBUFFER]=J),!0):!1}function Pt(L,J){let Y=_,ct=!1;if(L){Y=d.get(J),Y===void 0&&(Y=[],d.set(J,Y));const rt=L.textures;if(Y.length!==rt.length||Y[0]!==n.COLOR_ATTACHMENT0){for(let ot=0,bt=rt.length;ot<bt;ot++)Y[ot]=n.COLOR_ATTACHMENT0+ot;Y.length=rt.length,ct=!0}}else Y[0]!==n.BACK&&(Y[0]=n.BACK,ct=!0);ct&&n.drawBuffers(Y)}function ee(L){return M!==L?(n.useProgram(L),M=L,!0):!1}const re={[xs]:n.FUNC_ADD,[Vf]:n.FUNC_SUBTRACT,[Wf]:n.FUNC_REVERSE_SUBTRACT};re[Xf]=n.MIN,re[qf]=n.MAX;const Wt={[Yf]:n.ZERO,[Kf]:n.ONE,[Zf]:n.SRC_COLOR,[wu]:n.SRC_ALPHA,[ed]:n.SRC_ALPHA_SATURATE,[jf]:n.DST_COLOR,[Jf]:n.DST_ALPHA,[$f]:n.ONE_MINUS_SRC_COLOR,[Ru]:n.ONE_MINUS_SRC_ALPHA,[td]:n.ONE_MINUS_DST_COLOR,[Qf]:n.ONE_MINUS_DST_ALPHA,[nd]:n.CONSTANT_COLOR,[id]:n.ONE_MINUS_CONSTANT_COLOR,[sd]:n.CONSTANT_ALPHA,[rd]:n.ONE_MINUS_CONSTANT_ALPHA};function Be(L,J,Y,ct,rt,ot,bt,Gt,st,At){if(L===Wi){m===!0&&(Bt(n.BLEND),m=!1);return}if(m===!1&&(_t(n.BLEND),m=!0),L!==Gf){if(L!==p||At!==A){if((v!==xs||w!==xs)&&(n.blendEquation(n.FUNC_ADD),v=xs,w=xs),At)switch(L){case cr:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Oo:n.blendFunc(n.ONE,n.ONE);break;case gc:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case _c:n.blendFuncSeparate(n.DST_COLOR,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE);break;default:Qt("WebGLState: Invalid blending: ",L);break}else switch(L){case cr:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Oo:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ONE,n.ONE);break;case gc:Qt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case _c:Qt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Qt("WebGLState: Invalid blending: ",L);break}E=null,T=null,b=null,g=null,y.set(0,0,0),I=0,p=L,A=At}return}rt=rt||J,ot=ot||Y,bt=bt||ct,(J!==v||rt!==w)&&(n.blendEquationSeparate(re[J],re[rt]),v=J,w=rt),(Y!==E||ct!==T||ot!==b||bt!==g)&&(n.blendFuncSeparate(Wt[Y],Wt[ct],Wt[ot],Wt[bt]),E=Y,T=ct,b=ot,g=bt),(Gt.equals(y)===!1||st!==I)&&(n.blendColor(Gt.r,Gt.g,Gt.b,st),y.copy(Gt),I=st),p=L,A=!1}function we(L,J){L.side===qn?Bt(n.CULL_FACE):_t(n.CULL_FACE);let Y=L.side===rn;J&&(Y=!Y),on(Y),L.blending===cr&&L.transparent===!1?Be(Wi):Be(L.blending,L.blendEquation,L.blendSrc,L.blendDst,L.blendEquationAlpha,L.blendSrcAlpha,L.blendDstAlpha,L.blendColor,L.blendAlpha,L.premultipliedAlpha),a.setFunc(L.depthFunc),a.setTest(L.depthTest),a.setMask(L.depthWrite),r.setMask(L.colorWrite);const ct=L.stencilWrite;o.setTest(ct),ct&&(o.setMask(L.stencilWriteMask),o.setFunc(L.stencilFunc,L.stencilRef,L.stencilFuncMask),o.setOp(L.stencilFail,L.stencilZFail,L.stencilZPass)),De(L.polygonOffset,L.polygonOffsetFactor,L.polygonOffsetUnits),L.alphaToCoverage===!0?_t(n.SAMPLE_ALPHA_TO_COVERAGE):Bt(n.SAMPLE_ALPHA_TO_COVERAGE)}function on(L){C!==L&&(L?n.frontFace(n.CW):n.frontFace(n.CCW),C=L)}function me(L){L!==zf?(_t(n.CULL_FACE),L!==N&&(L===mc?n.cullFace(n.BACK):L===Hf?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):Bt(n.CULL_FACE),N=L}function zn(L){L!==U&&(O&&n.lineWidth(L),U=L)}function De(L,J,Y){L?(_t(n.POLYGON_OFFSET_FILL),(P!==J||B!==Y)&&(P=J,B=Y,a.getReversed()&&(J=-J,Y=-Y),n.polygonOffset(J,Y))):Bt(n.POLYGON_OFFSET_FILL)}function Mn(L){L?_t(n.SCISSOR_TEST):Bt(n.SCISSOR_TEST)}function Sn(L){L===void 0&&(L=n.TEXTURE0+V-1),j!==L&&(n.activeTexture(L),j=L)}function En(L,J,Y){Y===void 0&&(j===null?Y=n.TEXTURE0+V-1:Y=j);let ct=et[Y];ct===void 0&&(ct={type:void 0,texture:void 0},et[Y]=ct),(ct.type!==L||ct.texture!==J)&&(j!==Y&&(n.activeTexture(Y),j=Y),n.bindTexture(L,J||Rt[L]),ct.type=L,ct.texture=J)}function F(){const L=et[j];L!==void 0&&L.type!==void 0&&(n.bindTexture(L.type,null),L.type=void 0,L.texture=void 0)}function yn(){try{n.compressedTexImage2D(...arguments)}catch(L){Qt("WebGLState:",L)}}function fe(){try{n.compressedTexImage3D(...arguments)}catch(L){Qt("WebGLState:",L)}}function de(){try{n.texSubImage2D(...arguments)}catch(L){Qt("WebGLState:",L)}}function dt(){try{n.texSubImage3D(...arguments)}catch(L){Qt("WebGLState:",L)}}function Re(){try{n.compressedTexSubImage2D(...arguments)}catch(L){Qt("WebGLState:",L)}}function Ct(){try{n.compressedTexSubImage3D(...arguments)}catch(L){Qt("WebGLState:",L)}}function Nt(){try{n.texStorage2D(...arguments)}catch(L){Qt("WebGLState:",L)}}function R(){try{n.texStorage3D(...arguments)}catch(L){Qt("WebGLState:",L)}}function x(){try{n.texImage2D(...arguments)}catch(L){Qt("WebGLState:",L)}}function z(){try{n.texImage3D(...arguments)}catch(L){Qt("WebGLState:",L)}}function it(L){return f[L]!==void 0?f[L]:n.getParameter(L)}function Q(L,J){f[L]!==J&&(n.pixelStorei(L,J),f[L]=J)}function at(L){$.equals(L)===!1&&(n.scissor(L.x,L.y,L.z,L.w),$.copy(L))}function ut(L){gt.equals(L)===!1&&(n.viewport(L.x,L.y,L.z,L.w),gt.copy(L))}function K(L,J){let Y=c.get(J);Y===void 0&&(Y=new WeakMap,c.set(J,Y));let ct=Y.get(L);ct===void 0&&(ct=n.getUniformBlockIndex(J,L.name),n.uniformBlockBinding(J,ct,ct),Y.set(L,ct))}function Z(L,J,Y){const rt=c.get(J).get(L);l[rt]!==Y&&(n.bindBufferBase(n.UNIFORM_BUFFER,rt,Y),l[rt]=Y)}function lt(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),a.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),n.pixelStorei(n.PACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.BROWSER_DEFAULT_WEBGL),n.pixelStorei(n.PACK_ROW_LENGTH,0),n.pixelStorei(n.PACK_SKIP_PIXELS,0),n.pixelStorei(n.PACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_ROW_LENGTH,0),n.pixelStorei(n.UNPACK_IMAGE_HEIGHT,0),n.pixelStorei(n.UNPACK_SKIP_PIXELS,0),n.pixelStorei(n.UNPACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_SKIP_IMAGES,0),h={},f={},j=null,et={},u={},l={},d=new WeakMap,_=[],M=null,m=!1,p=null,v=null,E=null,T=null,w=null,b=null,g=null,y=new Lt(0,0,0),I=0,A=!1,C=null,N=null,U=null,P=null,B=null,$.set(0,0,n.canvas.width,n.canvas.height),gt.set(0,0,n.canvas.width,n.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:_t,disable:Bt,bindFramebuffer:Te,drawBuffers:Pt,useProgram:ee,setBlending:Be,setMaterial:we,setFlipSided:on,setCullFace:me,setLineWidth:zn,setPolygonOffset:De,setScissorTest:Mn,activeTexture:Sn,bindTexture:En,unbindTexture:F,compressedTexImage2D:yn,compressedTexImage3D:fe,texImage2D:x,texImage3D:z,pixelStorei:Q,getParameter:it,updateUBOMapping:K,uniformBlockBinding:Z,texStorage2D:Nt,texStorage3D:R,texSubImage2D:de,texSubImage3D:dt,compressedTexSubImage2D:Re,compressedTexSubImage3D:Ct,scissor:at,viewport:ut,reset:lt}}function X_(n,t,e,i,s,r,a){const o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Dt,h=new WeakMap,f=new Set;let u;const d=new WeakMap,_=new Set,M=new FinalizationRegistry(R=>_.delete(R));let m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(R,x){return m?new OffscreenCanvas(R,x):ya("canvas")}function v(R,x,z){let it=1;const Q=Nt(R);if((Q.width>z||Q.height>z)&&(it=z/Math.max(Q.width,Q.height)),it<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){const at=Math.floor(it*Q.width),ut=Math.floor(it*Q.height);u===void 0&&(u=p(at,ut));const K=x?p(at,ut):u;return K.width=at,K.height=ut,K.getContext("2d").drawImage(R,0,0,at,ut),It("WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+at+"x"+ut+")."),K}else return"data"in R&&It("WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),R;return R}function E(R){return R.generateMipmaps}function T(R){n.generateMipmap(R)}function w(R){return R.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?n.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function b(R,x,z,it,Q,at=!1){if(R!==null){if(n[R]!==void 0)return n[R];It("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let ut;it&&(ut=t.get("EXT_texture_norm16"),ut||It("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let K=x;if(x===n.RED&&(z===n.FLOAT&&(K=n.R32F),z===n.HALF_FLOAT&&(K=n.R16F),z===n.UNSIGNED_BYTE&&(K=n.R8),z===n.UNSIGNED_SHORT&&ut&&(K=ut.R16_EXT),z===n.SHORT&&ut&&(K=ut.R16_SNORM_EXT)),x===n.RED_INTEGER&&(z===n.UNSIGNED_BYTE&&(K=n.R8UI),z===n.UNSIGNED_SHORT&&(K=n.R16UI),z===n.UNSIGNED_INT&&(K=n.R32UI),z===n.BYTE&&(K=n.R8I),z===n.SHORT&&(K=n.R16I),z===n.INT&&(K=n.R32I)),x===n.RG&&(z===n.FLOAT&&(K=n.RG32F),z===n.HALF_FLOAT&&(K=n.RG16F),z===n.UNSIGNED_BYTE&&(K=n.RG8),z===n.UNSIGNED_SHORT&&ut&&(K=ut.RG16_EXT),z===n.SHORT&&ut&&(K=ut.RG16_SNORM_EXT)),x===n.RG_INTEGER&&(z===n.UNSIGNED_BYTE&&(K=n.RG8UI),z===n.UNSIGNED_SHORT&&(K=n.RG16UI),z===n.UNSIGNED_INT&&(K=n.RG32UI),z===n.BYTE&&(K=n.RG8I),z===n.SHORT&&(K=n.RG16I),z===n.INT&&(K=n.RG32I)),x===n.RGB_INTEGER&&(z===n.UNSIGNED_BYTE&&(K=n.RGB8UI),z===n.UNSIGNED_SHORT&&(K=n.RGB16UI),z===n.UNSIGNED_INT&&(K=n.RGB32UI),z===n.BYTE&&(K=n.RGB8I),z===n.SHORT&&(K=n.RGB16I),z===n.INT&&(K=n.RGB32I)),x===n.RGBA_INTEGER&&(z===n.UNSIGNED_BYTE&&(K=n.RGBA8UI),z===n.UNSIGNED_SHORT&&(K=n.RGBA16UI),z===n.UNSIGNED_INT&&(K=n.RGBA32UI),z===n.BYTE&&(K=n.RGBA8I),z===n.SHORT&&(K=n.RGBA16I),z===n.INT&&(K=n.RGBA32I)),x===n.RGB&&(z===n.UNSIGNED_SHORT&&ut&&(K=ut.RGB16_EXT),z===n.SHORT&&ut&&(K=ut.RGB16_SNORM_EXT),z===n.UNSIGNED_INT_5_9_9_9_REV&&(K=n.RGB9_E5),z===n.UNSIGNED_INT_10F_11F_11F_REV&&(K=n.R11F_G11F_B10F)),x===n.RGBA){const Z=at?Ea:Yt.getTransfer(Q);z===n.FLOAT&&(K=n.RGBA32F),z===n.HALF_FLOAT&&(K=n.RGBA16F),z===n.UNSIGNED_BYTE&&(K=Z===jt?n.SRGB8_ALPHA8:n.RGBA8),z===n.UNSIGNED_SHORT&&ut&&(K=ut.RGBA16_EXT),z===n.SHORT&&ut&&(K=ut.RGBA16_SNORM_EXT),z===n.UNSIGNED_SHORT_4_4_4_4&&(K=n.RGBA4),z===n.UNSIGNED_SHORT_5_5_5_1&&(K=n.RGB5_A1)}return(K===n.R16F||K===n.R32F||K===n.RG16F||K===n.RG32F||K===n.RGBA16F||K===n.RGBA32F)&&t.get("EXT_color_buffer_float"),K}function g(R,x){let z;return R?x===null||x===Kn||x===Ts?z=n.DEPTH24_STENCIL8:x===Nn?z=n.DEPTH32F_STENCIL8:x===dr&&(z=n.DEPTH24_STENCIL8,It("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):x===null||x===Kn||x===Ts?z=n.DEPTH_COMPONENT24:x===Nn?z=n.DEPTH_COMPONENT32F:x===dr&&(z=n.DEPTH_COMPONENT16),z}function y(R,x){return E(R)===!0||R.isFramebufferTexture&&R.minFilter!==He&&R.minFilter!==Oe?Math.log2(Math.max(x.width,x.height))+1:R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?x.mipmaps.length:1}function I(R){const x=new WeakRef(R);i.get(R).__ref=x,_.add(x),M.register(R,x,x)}function A(R){const x=i.get(R).__ref;x!==void 0&&(_.delete(x),M.unregister(x))}function C(R){U(R.target)}function N(R){P(R.target)}function U(R){R.removeEventListener("dispose",C),A(R),V(R),R.isVideoTexture&&h.delete(R),R.isHTMLTexture&&f.delete(R)}function P(R){R.removeEventListener("dispose",N),A(R),tt(R)}function B(){for(const R of _){const x=R.deref();x!==void 0&&(x.isRenderTarget===!0?P(x):U(x))}_.clear(),f.clear()}function V(R){const x=i.get(R);if(x.__webglInit===void 0)return;const z=R.source,it=d.get(z);if(it){const Q=it[x.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&O(R),Object.keys(it).length===0&&d.delete(z)}i.remove(R)}function O(R){const x=i.get(R);n.deleteTexture(x.__webglTexture);const z=R.source,it=d.get(z);delete it[x.__cacheKey],a.memory.textures--}function tt(R){const x=i.get(R);x.__depthDisposeCallback&&x.__depthDisposeCallback();const z=R.depthTexture;if(z&&z.renderTarget===R&&U(z),R.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(x.__webglFramebuffer[Q]))for(let at=0;at<x.__webglFramebuffer[Q].length;at++)n.deleteFramebuffer(x.__webglFramebuffer[Q][at]);else n.deleteFramebuffer(x.__webglFramebuffer[Q]);x.__webglDepthbuffer&&n.deleteRenderbuffer(x.__webglDepthbuffer[Q])}else{if(Array.isArray(x.__webglFramebuffer))for(let Q=0;Q<x.__webglFramebuffer.length;Q++)n.deleteFramebuffer(x.__webglFramebuffer[Q]);else n.deleteFramebuffer(x.__webglFramebuffer);if(x.__webglDepthbuffer&&n.deleteRenderbuffer(x.__webglDepthbuffer),x.__webglMultisampledFramebuffer&&n.deleteFramebuffer(x.__webglMultisampledFramebuffer),x.__webglColorRenderbuffer)for(let Q=0;Q<x.__webglColorRenderbuffer.length;Q++)x.__webglColorRenderbuffer[Q]&&n.deleteRenderbuffer(x.__webglColorRenderbuffer[Q]);x.__webglDepthRenderbuffer&&n.deleteRenderbuffer(x.__webglDepthRenderbuffer)}const it=R.textures;for(let Q=0,at=it.length;Q<at;Q++){const ut=i.get(it[Q]);ut.__webglTexture&&(n.deleteTexture(ut.__webglTexture),a.memory.textures--),i.remove(it[Q])}i.remove(R)}let X=0;function j(){X=0}function et(){return X}function yt(R){X=R}function Ft(){const R=X;return R>=s.maxTextures&&It("WebGLTextures: Trying to use "+(R+1)+" texture units while this GPU supports only "+s.maxTextures),X+=1,R}function $(R){const x=[];return x.push(R.wrapS),x.push(R.wrapT),x.push(R.wrapR||0),x.push(R.magFilter),x.push(R.minFilter),x.push(R.anisotropy),x.push(R.internalFormat),x.push(R.format),x.push(R.type),x.push(R.generateMipmaps),x.push(R.mipmapsAutoUpdate),x.push(R.premultiplyAlpha),x.push(R.flipY),x.push(R.unpackAlignment),x.push(R.colorSpace),x.join()}function gt(R,x){const z=i.get(R);if(R.isVideoTexture&&Re(R),R.isRenderTargetTexture===!1&&R.isExternalTexture!==!0&&R.version>0&&z.__version!==R.version){const it=R.image;if(it===null)It("WebGLRenderer: Texture marked for update but no image data found.");else if(it.complete===!1)It("WebGLRenderer: Texture marked for update but image is incomplete");else{we(z,R,x);return}}else R.isExternalTexture&&(z.__webglTexture=R.sourceTexture?R.sourceTexture:null);e.bindTexture(n.TEXTURE_2D,z.__webglTexture,n.TEXTURE0+x)}function Mt(R,x){const z=i.get(R);if(R.isRenderTargetTexture===!1&&R.version>0&&z.__version!==R.version){we(z,R,x);return}else R.isExternalTexture&&(z.__webglTexture=R.sourceTexture?R.sourceTexture:null);e.bindTexture(n.TEXTURE_2D_ARRAY,z.__webglTexture,n.TEXTURE0+x)}function Rt(R,x){const z=i.get(R);if(R.isRenderTargetTexture===!1&&R.version>0&&z.__version!==R.version){we(z,R,x);return}e.bindTexture(n.TEXTURE_3D,z.__webglTexture,n.TEXTURE0+x)}function _t(R,x){const z=i.get(R);if(R.version>0&&z.__version!==R.version){on(z,R,x);return}e.bindTexture(n.TEXTURE_CUBE_MAP,z.__webglTexture,n.TEXTURE0+x)}const Bt={[zi]:n.REPEAT,[Dn]:n.CLAMP_TO_EDGE,[Xo]:n.MIRRORED_REPEAT},Te={[He]:n.NEAREST,[ld]:n.NEAREST_MIPMAP_NEAREST,[br]:n.NEAREST_MIPMAP_LINEAR,[Oe]:n.LINEAR,[Va]:n.LINEAR_MIPMAP_NEAREST,[xi]:n.LINEAR_MIPMAP_LINEAR},Pt={[fd]:n.NEVER,[ku]:n.ALWAYS,[dd]:n.LESS,[Ou]:n.LEQUAL,[pd]:n.EQUAL,[Bu]:n.GEQUAL,[md]:n.GREATER,[gd]:n.NOTEQUAL};function ee(R,x){if(x.type===Nn&&t.has("OES_texture_float_linear")===!1&&(x.magFilter===Oe||x.magFilter===Va||x.magFilter===br||x.magFilter===xi||x.minFilter===Oe||x.minFilter===Va||x.minFilter===br||x.minFilter===xi)&&It("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(R,n.TEXTURE_WRAP_S,Bt[x.wrapS]),n.texParameteri(R,n.TEXTURE_WRAP_T,Bt[x.wrapT]),(R===n.TEXTURE_3D||R===n.TEXTURE_2D_ARRAY)&&n.texParameteri(R,n.TEXTURE_WRAP_R,Bt[x.wrapR]),n.texParameteri(R,n.TEXTURE_MAG_FILTER,Te[x.magFilter]),n.texParameteri(R,n.TEXTURE_MIN_FILTER,Te[x.minFilter]),x.compareFunction&&(n.texParameteri(R,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(R,n.TEXTURE_COMPARE_FUNC,Pt[x.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(x.magFilter===He||x.minFilter!==br&&x.minFilter!==xi||x.type===Nn&&t.has("OES_texture_float_linear")===!1)return;if(x.anisotropy>1||i.get(x).__currentAnisotropy){const z=t.get("EXT_texture_filter_anisotropic");n.texParameterf(R,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(x.anisotropy,s.getMaxAnisotropy())),i.get(x).__currentAnisotropy=x.anisotropy}}}function re(R,x){let z=!1;R.__webglInit===void 0&&(R.__webglInit=!0,x.addEventListener("dispose",C),I(x));const it=x.source;let Q=d.get(it);Q===void 0&&(Q={},d.set(it,Q));const at=$(x);if(at!==R.__cacheKey){Q[at]===void 0&&(Q[at]={texture:n.createTexture(),usedTimes:0},a.memory.textures++,z=!0),Q[at].usedTimes++;const ut=Q[R.__cacheKey];ut!==void 0&&(Q[R.__cacheKey].usedTimes--,ut.usedTimes===0&&O(x)),R.__cacheKey=at,R.__webglTexture=Q[at].texture}return z}function Wt(R,x,z){return Math.floor(Math.floor(R/z)/x)}function Be(R,x,z,it){const at=R.updateRanges;if(at.length===0)e.texSubImage2D(n.TEXTURE_2D,0,0,0,x.width,x.height,z,it,x.data);else{at.sort((L,J)=>L.start-J.start);let ut=0;for(let L=1;L<at.length;L++){const J=at[ut],Y=at[L],ct=J.start+J.count,rt=Wt(Y.start,x.width,4),ot=Wt(J.start,x.width,4);Y.start<=ct+1&&rt===ot&&Wt(Y.start+Y.count-1,x.width,4)===rt?J.count=Math.max(J.count,Y.start+Y.count-J.start):(++ut,at[ut]=Y)}at.length=ut+1;const K=e.getParameter(n.UNPACK_ROW_LENGTH),Z=e.getParameter(n.UNPACK_SKIP_PIXELS),lt=e.getParameter(n.UNPACK_SKIP_ROWS);e.pixelStorei(n.UNPACK_ROW_LENGTH,x.width);for(let L=0,J=at.length;L<J;L++){const Y=at[L],ct=Math.floor(Y.start/4),rt=Math.ceil(Y.count/4),ot=ct%x.width,bt=Math.floor(ct/x.width),Gt=rt,st=1;e.pixelStorei(n.UNPACK_SKIP_PIXELS,ot),e.pixelStorei(n.UNPACK_SKIP_ROWS,bt),e.texSubImage2D(n.TEXTURE_2D,0,ot,bt,Gt,st,z,it,x.data)}R.clearUpdateRanges(),e.pixelStorei(n.UNPACK_ROW_LENGTH,K),e.pixelStorei(n.UNPACK_SKIP_PIXELS,Z),e.pixelStorei(n.UNPACK_SKIP_ROWS,lt)}}function we(R,x,z){let it=n.TEXTURE_2D;(x.isDataArrayTexture||x.isCompressedArrayTexture)&&(it=n.TEXTURE_2D_ARRAY),x.isData3DTexture&&(it=n.TEXTURE_3D);const Q=re(R,x),at=x.source;e.bindTexture(it,R.__webglTexture,n.TEXTURE0+z);const ut=i.get(at);if(at.version!==ut.__version||Q===!0){if(e.activeTexture(n.TEXTURE0+z),(typeof ImageBitmap<"u"&&x.image instanceof ImageBitmap)===!1){const st=Yt.getPrimaries(Yt.workingColorSpace),At=x.colorSpace===_i?null:Yt.getPrimaries(x.colorSpace),Ht=x.colorSpace===_i||st===At?n.NONE:n.BROWSER_DEFAULT_WEBGL;e.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,x.flipY),e.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),e.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ht)}e.pixelStorei(n.UNPACK_ALIGNMENT,x.unpackAlignment);let Z=v(x.image,!1,s.maxTextureSize);Z=Ct(x,Z);const lt=r.convert(x.format,x.colorSpace),L=r.convert(x.type);let J=b(x.internalFormat,lt,L,x.normalized,x.colorSpace,x.isVideoTexture);ee(it,x);let Y;const ct=x.mipmaps,rt=x.isVideoTexture!==!0,ot=ut.__version===void 0||Q===!0,bt=at.dataReady,Gt=y(x,Z);if(x.isDepthTexture)J=g(x.format===Mi,x.type),ot&&(rt?e.texStorage2D(n.TEXTURE_2D,1,J,Z.width,Z.height):e.texImage2D(n.TEXTURE_2D,0,J,Z.width,Z.height,0,lt,L,null));else if(x.isDataTexture)if(ct.length>0){rt&&ot&&e.texStorage2D(n.TEXTURE_2D,Gt,J,ct[0].width,ct[0].height);for(let st=0,At=ct.length;st<At;st++)Y=ct[st],rt?bt&&e.texSubImage2D(n.TEXTURE_2D,st,0,0,Y.width,Y.height,lt,L,Y.data):e.texImage2D(n.TEXTURE_2D,st,J,Y.width,Y.height,0,lt,L,Y.data);x.generateMipmaps=!1}else rt?(ot&&e.texStorage2D(n.TEXTURE_2D,Gt,J,Z.width,Z.height),bt&&Be(x,Z,lt,L)):e.texImage2D(n.TEXTURE_2D,0,J,Z.width,Z.height,0,lt,L,Z.data);else if(x.isCompressedTexture)if(x.isCompressedArrayTexture){rt&&ot&&e.texStorage3D(n.TEXTURE_2D_ARRAY,Gt,J,ct[0].width,ct[0].height,Z.depth);for(let st=0,At=ct.length;st<At;st++)if(Y=ct[st],x.format!==Yn)if(lt!==null)if(rt){if(bt)if(x.layerUpdates.size>0){const Ht=Vc(Y.width,Y.height,x.format,x.type);for(const pt of x.layerUpdates){const ne=Y.data.subarray(pt*Ht/Y.data.BYTES_PER_ELEMENT,(pt+1)*Ht/Y.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,st,0,0,pt,Y.width,Y.height,1,lt,ne)}}else e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,st,0,0,0,Y.width,Y.height,Z.depth,lt,Y.data)}else e.compressedTexImage3D(n.TEXTURE_2D_ARRAY,st,J,Y.width,Y.height,Z.depth,0,Y.data,0,0);else It("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else rt?bt&&e.texSubImage3D(n.TEXTURE_2D_ARRAY,st,0,0,0,Y.width,Y.height,Z.depth,lt,L,Y.data):e.texImage3D(n.TEXTURE_2D_ARRAY,st,J,Y.width,Y.height,Z.depth,0,lt,L,Y.data);x.layerUpdates.size>0&&x.clearLayerUpdates()}else{rt&&ot&&e.texStorage2D(n.TEXTURE_2D,Gt,J,ct[0].width,ct[0].height);for(let st=0,At=ct.length;st<At;st++)Y=ct[st],x.format!==Yn?lt!==null?rt?bt&&e.compressedTexSubImage2D(n.TEXTURE_2D,st,0,0,Y.width,Y.height,lt,Y.data):e.compressedTexImage2D(n.TEXTURE_2D,st,J,Y.width,Y.height,0,Y.data):It("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):rt?bt&&e.texSubImage2D(n.TEXTURE_2D,st,0,0,Y.width,Y.height,lt,L,Y.data):e.texImage2D(n.TEXTURE_2D,st,J,Y.width,Y.height,0,lt,L,Y.data)}else if(x.isDataArrayTexture)if(rt){if(ot&&e.texStorage3D(n.TEXTURE_2D_ARRAY,Gt,J,Z.width,Z.height,Z.depth),bt)if(x.layerUpdates.size>0){const st=Vc(Z.width,Z.height,x.format,x.type);for(const At of x.layerUpdates){const Ht=Z.data.subarray(At*st/Z.data.BYTES_PER_ELEMENT,(At+1)*st/Z.data.BYTES_PER_ELEMENT);e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,At,Z.width,Z.height,1,lt,L,Ht)}x.clearLayerUpdates()}else e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,Z.width,Z.height,Z.depth,lt,L,Z.data)}else e.texImage3D(n.TEXTURE_2D_ARRAY,0,J,Z.width,Z.height,Z.depth,0,lt,L,Z.data);else if(x.isData3DTexture)rt?(ot&&e.texStorage3D(n.TEXTURE_3D,Gt,J,Z.width,Z.height,Z.depth),bt&&e.texSubImage3D(n.TEXTURE_3D,0,0,0,0,Z.width,Z.height,Z.depth,lt,L,Z.data)):e.texImage3D(n.TEXTURE_3D,0,J,Z.width,Z.height,Z.depth,0,lt,L,Z.data);else if(x.isFramebufferTexture){if(ot)if(rt)e.texStorage2D(n.TEXTURE_2D,Gt,J,Z.width,Z.height);else{let st=Z.width,At=Z.height;for(let Ht=0;Ht<Gt;Ht++)e.texImage2D(n.TEXTURE_2D,Ht,J,st,At,0,lt,L,null),st>>=1,At>>=1}}else if(x.isHTMLTexture){if("texElementImage2D"in n){const st=n.canvas;if(st.hasAttribute("layoutsubtree")||st.setAttribute("layoutsubtree","true"),Z.parentNode!==st){st.appendChild(Z),f.add(x),st.onpaint=At=>{const Ht=At.changedElements;for(const pt of f)Ht.includes(pt.image)&&(pt.needsUpdate=!0)},st.requestPaint();return}if(n.texElementImage2D.length===3)n.texElementImage2D(n.TEXTURE_2D,n.RGBA8,Z);else{const Ht=n.RGBA,pt=n.RGBA,ne=n.UNSIGNED_BYTE;n.texElementImage2D(n.TEXTURE_2D,0,Ht,pt,ne,Z)}n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE)}}else if(ct.length>0){if(rt&&ot){const st=Nt(ct[0]);e.texStorage2D(n.TEXTURE_2D,Gt,J,st.width,st.height)}for(let st=0,At=ct.length;st<At;st++)Y=ct[st],rt?bt&&e.texSubImage2D(n.TEXTURE_2D,st,0,0,lt,L,Y):e.texImage2D(n.TEXTURE_2D,st,J,lt,L,Y);x.generateMipmaps=!1}else if(rt){if(ot){const st=Nt(Z);e.texStorage2D(n.TEXTURE_2D,Gt,J,st.width,st.height)}bt&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,lt,L,Z)}else e.texImage2D(n.TEXTURE_2D,0,J,lt,L,Z);E(x)&&x.mipmapsAutoUpdate===!0&&T(it),ut.__version=at.version,x.onUpdate&&x.onUpdate(x)}R.__version=x.version}function on(R,x,z){if(x.image.length!==6)return;const it=re(R,x),Q=x.source;e.bindTexture(n.TEXTURE_CUBE_MAP,R.__webglTexture,n.TEXTURE0+z);const at=i.get(Q);if(Q.version!==at.__version||it===!0){e.activeTexture(n.TEXTURE0+z);const ut=Yt.getPrimaries(Yt.workingColorSpace),K=x.colorSpace===_i?null:Yt.getPrimaries(x.colorSpace),Z=x.colorSpace===_i||ut===K?n.NONE:n.BROWSER_DEFAULT_WEBGL;e.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,x.flipY),e.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),e.pixelStorei(n.UNPACK_ALIGNMENT,x.unpackAlignment),e.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Z);const lt=x.isCompressedTexture||x.image[0].isCompressedTexture,L=x.image[0]&&x.image[0].isDataTexture,J=[];for(let pt=0;pt<6;pt++)!lt&&!L?J[pt]=v(x.image[pt],!0,s.maxCubemapSize):J[pt]=L?x.image[pt].image:x.image[pt],J[pt]=Ct(x,J[pt]);const Y=J[0],ct=r.convert(x.format,x.colorSpace),rt=r.convert(x.type);let ot=b(x.internalFormat,ct,rt,x.normalized,x.colorSpace);const bt=x.isVideoTexture!==!0,Gt=at.__version===void 0||it===!0,st=Q.dataReady;let At=y(x,Y);ee(n.TEXTURE_CUBE_MAP,x);let Ht;if(x.isDepthTexture){if(ot=g(x.format===Mi,x.type),Gt)if(bt)e.texStorage2D(n.TEXTURE_CUBE_MAP,1,ot,Y.width,Y.height);else for(let pt=0;pt<6;pt++)e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,0,ot,Y.width,Y.height,0,ct,rt,null)}else if(lt){bt&&Gt&&e.texStorage2D(n.TEXTURE_CUBE_MAP,At,ot,Y.width,Y.height);for(let pt=0;pt<6;pt++){Ht=J[pt].mipmaps;for(let ne=0;ne<Ht.length;ne++){const Ne=Ht[ne];x.format!==Yn?ct!==null?bt?st&&e.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,ne,0,0,Ne.width,Ne.height,ct,Ne.data):e.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,ne,ot,Ne.width,Ne.height,0,Ne.data):It("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):bt?st&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,ne,0,0,Ne.width,Ne.height,ct,rt,Ne.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,ne,ot,Ne.width,Ne.height,0,ct,rt,Ne.data)}}}else{if(Ht=x.mipmaps,bt&&Gt){Ht.length>0&&At++;const pt=Nt(J[0]);e.texStorage2D(n.TEXTURE_CUBE_MAP,At,ot,pt.width,pt.height)}for(let pt=0;pt<6;pt++)if(L){bt?st&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,0,0,0,J[pt].width,J[pt].height,ct,rt,J[pt].data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,0,ot,J[pt].width,J[pt].height,0,ct,rt,J[pt].data);for(let ne=0;ne<Ht.length;ne++){const li=Ht[ne].image[pt].image;bt?st&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,ne+1,0,0,li.width,li.height,ct,rt,li.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,ne+1,ot,li.width,li.height,0,ct,rt,li.data)}}else{bt?st&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,0,0,0,ct,rt,J[pt]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,0,ot,ct,rt,J[pt]);for(let ne=0;ne<Ht.length;ne++){const Ne=Ht[ne];bt?st&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,ne+1,0,0,ct,rt,Ne.image[pt]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+pt,ne+1,ot,ct,rt,Ne.image[pt])}}}E(x)&&x.mipmapsAutoUpdate===!0&&T(n.TEXTURE_CUBE_MAP),at.__version=Q.version,x.onUpdate&&x.onUpdate(x)}R.__version=x.version}function me(R,x,z,it,Q,at){const ut=r.convert(z.format,z.colorSpace),K=r.convert(z.type),Z=b(z.internalFormat,ut,K,z.normalized,z.colorSpace),lt=i.get(x),L=i.get(z);if(L.__renderTarget=x,!lt.__hasExternalTextures){const J=Math.max(1,x.width>>at),Y=Math.max(1,x.height>>at);Q===n.TEXTURE_3D||Q===n.TEXTURE_2D_ARRAY?e.texImage3D(Q,at,Z,J,Y,x.depth,0,ut,K,null):e.texImage2D(Q,at,Z,J,Y,0,ut,K,null)}e.bindFramebuffer(n.FRAMEBUFFER,R),dt(x)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,it,Q,L.__webglTexture,0,de(x)):(Q===n.TEXTURE_2D||Q>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,it,Q,L.__webglTexture,at),e.bindFramebuffer(n.FRAMEBUFFER,null)}function zn(R,x,z){if(n.bindRenderbuffer(n.RENDERBUFFER,R),x.depthBuffer){const it=x.depthTexture,Q=it&&it.isDepthTexture?it.type:null,at=g(x.stencilBuffer,Q),ut=x.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;dt(x)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,de(x),at,x.width,x.height):z?n.renderbufferStorageMultisample(n.RENDERBUFFER,de(x),at,x.width,x.height):n.renderbufferStorage(n.RENDERBUFFER,at,x.width,x.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,ut,n.RENDERBUFFER,R)}else{const it=x.textures;for(let Q=0;Q<it.length;Q++){const at=it[Q],ut=r.convert(at.format,at.colorSpace),K=r.convert(at.type),Z=b(at.internalFormat,ut,K,at.normalized,at.colorSpace);dt(x)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,de(x),Z,x.width,x.height):z?n.renderbufferStorageMultisample(n.RENDERBUFFER,de(x),Z,x.width,x.height):n.renderbufferStorage(n.RENDERBUFFER,Z,x.width,x.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function De(R,x,z){const it=x.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(n.FRAMEBUFFER,R),!(x.depthTexture&&x.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");const Q=i.get(x.depthTexture);Q.__renderTarget=x;const at=it?x.depthTexture.image[0]:x.depthTexture.image;(!Q.__webglTexture||at.width!==x.width||at.height!==x.height)&&(at.width=x.width,at.height=x.height,x.depthTexture.needsUpdate=!0),it?_t(x.depthTexture,0):gt(x.depthTexture,0);const ut=Q.__webglTexture,K=de(x),Z=it?n.TEXTURE_CUBE_MAP_POSITIVE_X+z:n.TEXTURE_2D,lt=x.depthTexture.format===Mi?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;if(x.depthTexture.format===yi)dt(x)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,lt,Z,ut,0,K):n.framebufferTexture2D(n.FRAMEBUFFER,lt,Z,ut,0);else if(x.depthTexture.format===Mi)dt(x)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,lt,Z,ut,0,K):n.framebufferTexture2D(n.FRAMEBUFFER,lt,Z,ut,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Mn(R){const x=i.get(R),z=R.isWebGLCubeRenderTarget===!0;if(x.__boundDepthTexture!==R.depthTexture){const it=R.depthTexture;if(x.__depthDisposeCallback&&x.__depthDisposeCallback(),it){const Q=()=>{delete x.__boundDepthTexture,delete x.__depthDisposeCallback,it.removeEventListener("dispose",Q)};it.addEventListener("dispose",Q),x.__depthDisposeCallback=Q}x.__boundDepthTexture=it}if(R.depthTexture&&!x.__autoAllocateDepthBuffer)if(z)for(let it=0;it<6;it++)De(x.__webglFramebuffer[it],R,it);else R.texture.mipmaps.length>0?De(x.__webglFramebuffer[0],R,0):De(x.__webglFramebuffer,R,0);else if(z){x.__webglDepthbuffer=[];for(let it=0;it<6;it++)if(e.bindFramebuffer(n.FRAMEBUFFER,x.__webglFramebuffer[it]),x.__webglDepthbuffer[it]===void 0)x.__webglDepthbuffer[it]=n.createRenderbuffer(),zn(x.__webglDepthbuffer[it],R,!1);else{const Q=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,at=x.__webglDepthbuffer[it];n.bindRenderbuffer(n.RENDERBUFFER,at),n.framebufferRenderbuffer(n.FRAMEBUFFER,Q,n.RENDERBUFFER,at)}}else if(R.texture.mipmaps.length>0?e.bindFramebuffer(n.FRAMEBUFFER,x.__webglFramebuffer[0]):e.bindFramebuffer(n.FRAMEBUFFER,x.__webglFramebuffer),x.__webglDepthbuffer===void 0)x.__webglDepthbuffer=n.createRenderbuffer(),zn(x.__webglDepthbuffer,R,!1);else{const Q=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,at=x.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,at),n.framebufferRenderbuffer(n.FRAMEBUFFER,Q,n.RENDERBUFFER,at)}e.bindFramebuffer(n.FRAMEBUFFER,null)}function Sn(R,x,z){const it=i.get(R);x!==void 0&&me(it.__webglFramebuffer,R,R.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),z!==void 0&&Mn(R)}function En(R){const x=R.texture,z=i.get(R),it=i.get(x);R.addEventListener("dispose",N),I(R);const Q=R.textures,at=R.isWebGLCubeRenderTarget===!0,ut=Q.length>1;if(ut||(it.__webglTexture===void 0&&(it.__webglTexture=n.createTexture()),it.__version=x.version,a.memory.textures++),at){z.__webglFramebuffer=[];for(let K=0;K<6;K++)if(x.mipmaps.length>0){z.__webglFramebuffer[K]=[];for(let Z=0;Z<x.mipmaps.length;Z++)z.__webglFramebuffer[K][Z]=n.createFramebuffer()}else z.__webglFramebuffer[K]=n.createFramebuffer()}else{if(x.mipmaps.length>0){z.__webglFramebuffer=[];for(let K=0;K<x.mipmaps.length;K++)z.__webglFramebuffer[K]=n.createFramebuffer()}else z.__webglFramebuffer=n.createFramebuffer();if(ut)for(let K=0,Z=Q.length;K<Z;K++){const lt=i.get(Q[K]);lt.__webglTexture===void 0&&(lt.__webglTexture=n.createTexture(),a.memory.textures++)}if(R.samples>0&&dt(R)===!1){z.__webglMultisampledFramebuffer=n.createFramebuffer(),z.__webglColorRenderbuffer=[],e.bindFramebuffer(n.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let K=0;K<Q.length;K++){const Z=Q[K];z.__webglColorRenderbuffer[K]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,z.__webglColorRenderbuffer[K]);const lt=r.convert(Z.format,Z.colorSpace),L=r.convert(Z.type),J=b(Z.internalFormat,lt,L,Z.normalized,Z.colorSpace,R.isXRRenderTarget===!0),Y=de(R);n.renderbufferStorageMultisample(n.RENDERBUFFER,Y,J,R.width,R.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+K,n.RENDERBUFFER,z.__webglColorRenderbuffer[K])}n.bindRenderbuffer(n.RENDERBUFFER,null),R.depthBuffer&&(z.__webglDepthRenderbuffer=n.createRenderbuffer(),zn(z.__webglDepthRenderbuffer,R,!0)),e.bindFramebuffer(n.FRAMEBUFFER,null)}}if(at){e.bindTexture(n.TEXTURE_CUBE_MAP,it.__webglTexture),ee(n.TEXTURE_CUBE_MAP,x);for(let K=0;K<6;K++)if(x.mipmaps.length>0)for(let Z=0;Z<x.mipmaps.length;Z++)me(z.__webglFramebuffer[K][Z],R,x,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Z);else me(z.__webglFramebuffer[K],R,x,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0);E(x)?T(n.TEXTURE_CUBE_MAP):x.mipmaps.length>0&&n.texParameteri(n.TEXTURE_CUBE_MAP,n.TEXTURE_MAX_LEVEL,x.mipmaps.length-1),e.unbindTexture()}else if(ut){for(let K=0,Z=Q.length;K<Z;K++){const lt=Q[K],L=i.get(lt);let J=n.TEXTURE_2D;(R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(J=R.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),e.bindTexture(J,L.__webglTexture),ee(J,lt),me(z.__webglFramebuffer,R,lt,n.COLOR_ATTACHMENT0+K,J,0),E(lt)&&T(J)}e.unbindTexture()}else{let K=n.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(K=R.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),e.bindTexture(K,it.__webglTexture),ee(K,x),x.mipmaps.length>0)for(let Z=0;Z<x.mipmaps.length;Z++)me(z.__webglFramebuffer[Z],R,x,n.COLOR_ATTACHMENT0,K,Z);else me(z.__webglFramebuffer,R,x,n.COLOR_ATTACHMENT0,K,0);E(x)?T(K):x.mipmaps.length>0&&n.texParameteri(K,n.TEXTURE_MAX_LEVEL,x.mipmaps.length-1),e.unbindTexture()}R.depthBuffer&&Mn(R)}function F(R){const x=R.textures;for(let z=0,it=x.length;z<it;z++){const Q=x[z];if(E(Q)&&Q.mipmapsAutoUpdate===!0){const at=w(R),ut=i.get(Q).__webglTexture;e.bindTexture(at,ut),T(at),e.unbindTexture()}}}const yn=[];function fe(R){if(R.samples>0){if(dt(R)===!1){const x=R.textures,z=R.width,it=R.height;let Q=n.COLOR_BUFFER_BIT;const at=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,ut=i.get(R),K=x.length>1;if(K)for(let lt=0;lt<x.length;lt++)e.bindFramebuffer(n.FRAMEBUFFER,ut.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+lt,n.RENDERBUFFER,null),e.bindFramebuffer(n.FRAMEBUFFER,ut.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+lt,n.TEXTURE_2D,null,0);e.bindFramebuffer(n.READ_FRAMEBUFFER,ut.__webglMultisampledFramebuffer),R.texture.mipmaps.length>0?e.bindFramebuffer(n.DRAW_FRAMEBUFFER,ut.__webglFramebuffer[0]):e.bindFramebuffer(n.DRAW_FRAMEBUFFER,ut.__webglFramebuffer);for(let lt=0;lt<x.length;lt++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(Q|=n.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(Q|=n.STENCIL_BUFFER_BIT)),K){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,ut.__webglColorRenderbuffer[lt]);const L=i.get(x[lt]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,L,0)}n.blitFramebuffer(0,0,z,it,0,0,z,it,Q,n.NEAREST),l===!0&&(yn.length=0,yn.push(n.COLOR_ATTACHMENT0+lt),R.depthBuffer&&R.storeMultisampledDepthBuffer===!1&&yn.push(at),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,yn))}if(e.bindFramebuffer(n.READ_FRAMEBUFFER,null),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),K)for(let lt=0;lt<x.length;lt++){e.bindFramebuffer(n.FRAMEBUFFER,ut.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+lt,n.RENDERBUFFER,ut.__webglColorRenderbuffer[lt]);const L=i.get(x[lt]).__webglTexture;e.bindFramebuffer(n.FRAMEBUFFER,ut.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+lt,n.TEXTURE_2D,L,0)}e.bindFramebuffer(n.DRAW_FRAMEBUFFER,ut.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.storeMultisampledDepthBuffer===!1&&l){const x=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[x])}}}function de(R){return Math.min(s.maxSamples,R.samples)}function dt(R){const x=i.get(R);return R.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&x.__useRenderToTexture!==!1}function Re(R){const x=a.render.frame;h.get(R)!==x&&(h.set(R,x),R.update())}function Ct(R,x){const z=R.colorSpace,it=R.format,Q=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||z!==Sa&&z!==_i&&(Yt.getTransfer(z)===jt?(it!==Yn||Q!==xn)&&It("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Qt("WebGLTextures: Unsupported texture color space:",z)),x}function Nt(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(c.width=R.naturalWidth||R.width,c.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(c.width=R.displayWidth,c.height=R.displayHeight):(c.width=R.width,c.height=R.height),c}this.allocateTextureUnit=Ft,this.resetTextureUnits=j,this.getTextureUnits=et,this.setTextureUnits=yt,this.setTexture2D=gt,this.setTexture2DArray=Mt,this.setTexture3D=Rt,this.setTextureCube=_t,this.rebindTextures=Sn,this.setupRenderTarget=En,this.updateRenderTargetMipmap=F,this.updateMultisampleRenderTarget=fe,this.setupDepthRenderbuffer=Mn,this.setupFrameBufferTexture=me,this.useMultisampledRTT=dt,this.dispose=B}function q_(n,t){function e(i,s=_i){let r;const a=Yt.getTransfer(s);if(i===xn)return n.UNSIGNED_BYTE;if(i===kl)return n.UNSIGNED_SHORT_4_4_4_4;if(i===zl)return n.UNSIGNED_SHORT_5_5_5_1;if(i===Du)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===Nu)return n.UNSIGNED_INT_10F_11F_11F_REV;if(i===Lu)return n.BYTE;if(i===Iu)return n.SHORT;if(i===dr)return n.UNSIGNED_SHORT;if(i===Bl)return n.INT;if(i===Kn)return n.UNSIGNED_INT;if(i===Nn)return n.FLOAT;if(i===an)return n.HALF_FLOAT;if(i===Uu)return n.ALPHA;if(i===Fu)return n.RGB;if(i===Yn)return n.RGBA;if(i===yi)return n.DEPTH_COMPONENT;if(i===Mi)return n.DEPTH_STENCIL;if(i===Hl)return n.RED;if(i===Gl)return n.RED_INTEGER;if(i===Yi)return n.RG;if(i===Vl)return n.RG_INTEGER;if(i===Wl)return n.RGBA_INTEGER;if(i===ca||i===ha||i===ua||i===fa)if(a===jt)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===ca)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===ha)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===ua)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===fa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===ca)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===ha)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===ua)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===fa)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===qo||i===Yo||i===Ko||i===Zo)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===qo)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===Yo)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Ko)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===Zo)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===$o||i===Jo||i===Qo||i===jo||i===tl||i===xa||i===el)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(i===$o||i===Jo)return a===jt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===Qo)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(i===jo)return r.COMPRESSED_R11_EAC;if(i===tl)return r.COMPRESSED_SIGNED_R11_EAC;if(i===xa)return r.COMPRESSED_RG11_EAC;if(i===el)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(i===nl||i===il||i===sl||i===rl||i===al||i===ol||i===ll||i===cl||i===hl||i===ul||i===fl||i===dl||i===pl||i===ml)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(i===nl)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===il)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===sl)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===rl)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===al)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===ol)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===ll)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===cl)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===hl)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===ul)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===fl)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===dl)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===pl)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===ml)return a===jt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===gl||i===_l||i===vl)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(i===gl)return a===jt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===_l)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===vl)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===xl||i===Ml||i===Ma||i===Sl)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(i===xl)return r.COMPRESSED_RED_RGTC1_EXT;if(i===Ml)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Ma)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Sl)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Ts?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:e}}const Y_=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,K_=`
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

}`;class Z_{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){const i=new Ju(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=i}}getMesh(t){if(this.texture!==null&&this.mesh===null){const e=t.cameras[0].viewport,i=new nn({vertexShader:Y_,fragmentShader:K_,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Je(new La(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class $_ extends $i{constructor(t,e){super();const i=this;let s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,f=null,u=null,d=null,_=null;const M=typeof XRWebGLBinding<"u",m=new Z_,p={},v=e.getContextAttributes();let E=null,T=null;const w=[],b=[],g=new Dt;let y=null,I=null;const A=new Ln;A.viewport=new ye;const C=new Ln;C.viewport=new ye;const N=[A,C],U=new ap;let P=null,B=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let gt=w[$];return gt===void 0&&(gt=new Qa,w[$]=gt),gt.getTargetRaySpace()},this.getControllerGrip=function($){let gt=w[$];return gt===void 0&&(gt=new Qa,w[$]=gt),gt.getGripSpace()},this.getHand=function($){let gt=w[$];return gt===void 0&&(gt=new Qa,w[$]=gt),gt.getHandSpace()};function V($){const gt=b.indexOf($.inputSource);if(gt===-1)return;const Mt=w[gt];Mt!==void 0&&(Mt.update($.inputSource,$.frame,c||a),Mt.dispatchEvent({type:$.type,data:$.inputSource}))}function O(){s.removeEventListener("select",V),s.removeEventListener("selectstart",V),s.removeEventListener("selectend",V),s.removeEventListener("squeeze",V),s.removeEventListener("squeezestart",V),s.removeEventListener("squeezeend",V),s.removeEventListener("end",O),s.removeEventListener("inputsourceschange",tt);for(let $=0;$<w.length;$++){const gt=b[$];gt!==null&&(b[$]=null,w[$].disconnect(gt))}P=null,B=null,m.reset();for(const $ in p)delete p[$];if(t.setRenderTarget(E),d=null,u=null,f=null,s=null,T=null,Ft.stop(),i.isPresenting=!1,t.setPixelRatio(y),t.setSize(g.width,g.height,!1),I!==null){const $=I.camera;$.fov=I.fov,$.zoom=I.zoom,$.updateProjectionMatrix(),I=null}i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){r=$,i.isPresenting===!0&&It("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){o=$,i.isPresenting===!0&&It("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function($){c=$},this.getBaseLayer=function(){return u!==null?u:d},this.getBinding=function(){return f===null&&M&&(f=new XRWebGLBinding(s,e)),f},this.getFrame=function(){return _},this.getSession=function(){return s},this.setSession=async function($){if(s=$,s!==null){if(E=t.getRenderTarget(),s.addEventListener("select",V),s.addEventListener("selectstart",V),s.addEventListener("selectend",V),s.addEventListener("squeeze",V),s.addEventListener("squeezestart",V),s.addEventListener("squeezeend",V),s.addEventListener("end",O),s.addEventListener("inputsourceschange",tt),v.xrCompatible!==!0&&await e.makeXRCompatible(),y=t.getPixelRatio(),t.getSize(g),M&&"createProjectionLayer"in XRWebGLBinding.prototype){let Mt=null,Rt=null,_t=null;v.depth&&(_t=v.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,Mt=v.stencil?Mi:yi,Rt=v.stencil?Ts:Kn);const Bt={colorFormat:e.RGBA8,depthFormat:_t,scaleFactor:r};f=this.getBinding(),u=f.createProjectionLayer(Bt),s.updateRenderState({layers:[u]}),t.setPixelRatio(1),t.setSize(u.textureWidth,u.textureHeight,!1),T=new pn(u.textureWidth,u.textureHeight,{format:Yn,type:xn,depthTexture:new bs(u.textureWidth,u.textureHeight,Rt,void 0,void 0,void 0,void 0,void 0,void 0,Mt),stencilBuffer:v.stencil,colorSpace:t.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}else{const Mt={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,e,Mt),s.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),T=new pn(d.framebufferWidth,d.framebufferHeight,{format:Yn,type:xn,colorSpace:t.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}T.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),Ft.setContext(s),Ft.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function tt($){for(let gt=0;gt<$.removed.length;gt++){const Mt=$.removed[gt],Rt=b.indexOf(Mt);Rt>=0&&(b[Rt]=null,w[Rt].disconnect(Mt))}for(let gt=0;gt<$.added.length;gt++){const Mt=$.added[gt];let Rt=b.indexOf(Mt);if(Rt===-1){for(let Bt=0;Bt<w.length;Bt++)if(Bt>=b.length){b.push(Mt),Rt=Bt;break}else if(b[Bt]===null){b[Bt]=Mt,Rt=Bt;break}if(Rt===-1)break}const _t=w[Rt];_t&&_t.connect(Mt)}}function X($,gt){gt===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(gt.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(s===null)return;let gt=$.near,Mt=$.far;m.texture!==null&&(m.depthNear>0&&(gt=m.depthNear),m.depthFar>0&&(Mt=m.depthFar)),U.near=C.near=A.near=gt,U.far=C.far=A.far=Mt,(P!==U.near||B!==U.far)&&(s.updateRenderState({depthNear:U.near,depthFar:U.far}),P=U.near,B=U.far),U.layers.mask=$.layers.mask|6,A.layers.mask=U.layers.mask&-5,C.layers.mask=U.layers.mask&-3;const Rt=$.parent,_t=U.cameras;X(U,Rt);for(let Bt=0;Bt<_t.length;Bt++)X(_t[Bt],Rt);U.projectionMatrix.copy(A.projectionMatrix),U.projectionMatrixInverse.copy(A.projectionMatrixInverse),I===null&&$.isPerspectiveCamera&&(I={camera:$,fov:$.fov,zoom:$.zoom}),j($,U,Rt)};function j($,gt,Mt){Mt===null?$.matrix.copy(gt.matrixWorld):($.matrix.copy(Mt.matrixWorld),$.matrix.invert(),$.matrix.multiply(gt.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(gt.projectionMatrix),$.projectionMatrixInverse.copy(gt.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=yl*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return U},this.getFoveation=function(){if(!(u===null&&d===null))return l},this.setFoveation=function($){l=$,u!==null&&(u.fixedFoveation=$),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=$)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(U)},this.getCameraTexture=function($){return p[$]};let et=null;function yt($,gt){if(h=gt.getViewerPose(c||a),_=gt,h!==null){const Mt=h.views;d!==null&&(t.setRenderTargetFramebuffer(T,d.framebuffer),t.setRenderTarget(T));let Rt=!1;Mt.length!==U.cameras.length&&(U.cameras.length=0,Rt=!0);for(let Pt=0;Pt<Mt.length;Pt++){const ee=Mt[Pt];let re=null;if(d!==null)re=d.getViewport(ee);else{const Be=f.getViewSubImage(u,ee);re=Be.viewport,Pt===0&&(t.setRenderTargetTextures(T,Be.colorTexture,Be.depthStencilTexture),t.setRenderTarget(T))}let Wt=N[Pt];Wt===void 0&&(Wt=new Ln,Wt.layers.enable(Pt),Wt.viewport=new ye,N[Pt]=Wt),Wt.matrix.fromArray(ee.transform.matrix),Wt.matrix.decompose(Wt.position,Wt.quaternion,Wt.scale),Wt.projectionMatrix.fromArray(ee.projectionMatrix),Wt.projectionMatrixInverse.copy(Wt.projectionMatrix).invert(),Wt.viewport.set(re.x,re.y,re.width,re.height),Pt===0&&(U.matrix.copy(Wt.matrix),U.matrix.decompose(U.position,U.quaternion,U.scale)),Rt===!0&&U.cameras.push(Wt)}const _t=s.enabledFeatures;if(_t&&_t.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&M){f=i.getBinding();const Pt=f.getDepthInformation(Mt[0]);Pt&&Pt.isValid&&Pt.texture&&m.init(Pt,s.renderState)}if(_t&&_t.includes("camera-access")&&M){t.state.unbindTexture(),f=i.getBinding();for(let Pt=0;Pt<Mt.length;Pt++){const ee=Mt[Pt].camera;if(ee){let re=p[ee];re||(re=new Ju,p[ee]=re);const Wt=f.getCameraImage(ee);re.sourceTexture=Wt}}}}for(let Mt=0;Mt<w.length;Mt++){const Rt=b[Mt],_t=w[Mt];Rt!==null&&_t!==void 0&&_t.update(Rt,gt,c||a)}et&&et($,gt),gt.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:gt}),_=null}const Ft=new nf;Ft.setAnimationLoop(yt),this.setAnimationLoop=function($){et=$},this.dispose=function(){}}}const J_=new se,df=new zt;df.set(-1,0,0,0,1,0,0,0,1);function Q_(n,t){function e(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function i(m,p){p.color.getRGB(m.fogColor.value,Qu(n)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,v,E,T){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(m,p):p.isMeshLambertMaterial?(r(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(m,p),f(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(m,p),u(m,p),p.isMeshPhysicalMaterial&&d(m,p,T)):p.isMeshMatcapMaterial?(r(m,p),_(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),M(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(a(m,p),p.isLineDashedMaterial&&o(m,p)):p.isPointsMaterial?l(m,p,v,E):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,e(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===rn&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,e(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===rn&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,e(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,e(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);const v=t.get(p),E=v.envMap,T=v.envMapRotation;E&&(m.envMap.value=E,m.envMapRotation.value.setFromMatrix4(J_.makeRotationFromEuler(T)).transpose(),E.isCubeTexture&&E.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(df),m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,m.aoMapTransform))}function a(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform))}function o(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,v,E){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*v,m.scale.value=E*.5,p.map&&(m.map.value=p.map,e(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function f(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function u(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function d(m,p,v){m.ior.value=p.ior,p.diffuseRoughness>0&&(m.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=p.diffuseRoughnessMap,e(p.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===rn&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.retroreflectivity>0&&(m.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=v.texture,m.transmissionSamplerSize.value.set(v.width,v.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,m.specularIntensityMapTransform))}function _(m,p){p.matcap&&(m.matcap.value=p.matcap)}function M(m,p){const v=t.get(p).light;m.referencePosition.value.setFromMatrixPosition(v.matrixWorld),m.nearDistance.value=v.shadow.camera.near,m.farDistance.value=v.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function j_(n,t,e,i){let s={},r={};function a(v,E){const T=E.program;i.uniformBlockBinding(v,T,s[v.id])}function o(v,E){let T=s[v.id];T===void 0&&(_(v),T=l(v),s[v.id]=T,v.addEventListener("dispose",m));const w=E.program;i.updateUBOMapping(v,w);const b=t.render.frame;r[v.id]!==b&&(c(v),r[v.id]=b)}function l(v){const E=n.createBuffer(),T=v.__size,w=v.usage;return n.bindBuffer(n.UNIFORM_BUFFER,E),n.bufferData(n.UNIFORM_BUFFER,T,w),n.bindBuffer(n.UNIFORM_BUFFER,null),E}function c(v){const E=s[v.id],T=v.uniforms,w=v.__cache;n.bindBuffer(n.UNIFORM_BUFFER,E);for(let b=0,g=T.length;b<g;b++){const y=T[b];if(Array.isArray(y))for(let I=0,A=y.length;I<A;I++)h(y[I],b,I,w);else h(y,b,0,w)}n.bindBuffer(n.UNIFORM_BUFFER,null)}function h(v,E,T,w){if(u(v,E,T,w)===!0){const b=v.__offset,g=v.value;if(Array.isArray(g)){let y=0;for(let I=0;I<g.length;I++){const A=g[I],C=M(A,!0);f(A,v.__data,y),y+=C.storage/Float32Array.BYTES_PER_ELEMENT}}else f(g,v.__data,0);n.bufferSubData(n.UNIFORM_BUFFER,b,v.__data)}}function f(v,E,T){typeof v=="number"||typeof v=="boolean"?E[T]=v:v.isMatrix3?(E[T]=v.elements[0],E[T+1]=v.elements[1],E[T+2]=v.elements[2],E[T+3]=0,E[T+4]=v.elements[3],E[T+5]=v.elements[4],E[T+6]=v.elements[5],E[T+7]=0,E[T+8]=v.elements[6],E[T+9]=v.elements[7],E[T+10]=v.elements[8],E[T+11]=0):ArrayBuffer.isView(v)?E.set(v.subarray(0,E.length-T),T):v.toArray(E,T)}function u(v,E,T,w){const b=v.value,g=E+"_"+T;if(Array.isArray(b)){w[g]===void 0&&(w[g]=[]);const y=w[g];let I=!1;for(let A=0;A<b.length;A++)d(b[A],y,A)===!0&&(I=!0);return I}return d(b,w,g)}function d(v,E,T){if(E[T]===void 0)return typeof v=="number"||typeof v=="boolean"?E[T]=v:ArrayBuffer.isView(v)?E[T]=v.slice():E[T]=v.clone(),!0;{const w=E[T];if(typeof v=="number"||typeof v=="boolean"){if(w!==v)return E[T]=v,!0}else{if(ArrayBuffer.isView(v))return!0;if(w.equals(v)===!1)return w.copy(v),!0}}return!1}function _(v){const E=v.uniforms;let T=0;const w=16;for(let g=0,y=E.length;g<y;g++){const I=Array.isArray(E[g])?E[g]:[E[g]];for(let A=0,C=I.length;A<C;A++){const N=I[A],U=Array.isArray(N.value)?N.value:[N.value],P=Array.isArray(E[g])||Array.isArray(N.value);let B=T;for(let O=0,tt=U.length;O<tt;O++){const X=U[O],j=M(X,P),et=T%w,yt=et%j.boundary,Ft=et+yt;T+=yt,Ft!==0&&w-Ft<j.storage&&(T+=w-Ft),O===0&&(B=T),T+=j.storage}const V=N.type==="int"?Int32Array:N.type==="uint"?Uint32Array:Float32Array;N.__data=new V((T-B)/Float32Array.BYTES_PER_ELEMENT),N.__offset=B}}const b=T%w;return b>0&&(T+=w-b),v.__size=T,v.__cache={},this}function M(v,E){const T={boundary:0,storage:0};return typeof v=="number"||typeof v=="boolean"?(T.boundary=4,T.storage=4):v.isVector2?(T.boundary=8,T.storage=8):v.isVector3||v.isColor?(T.boundary=16,T.storage=12):v.isVector4?(T.boundary=16,T.storage=16):v.isMatrix3?(T.boundary=16,T.storage=48):v.isMatrix4?(T.boundary=16,T.storage=64):v.isTexture?It("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(v)?(T.boundary=16,T.storage=v.byteLength):It("WebGLRenderer: Unsupported uniform value type.",v),E===!0&&(T.boundary=16,T.storage=Math.ceil(T.storage/16)*16),T}function m(v){const E=v.target;E.removeEventListener("dispose",m),n.deleteBuffer(s[E.id]),delete s[E.id],delete r[E.id]}function p(){for(const v in s)n.deleteBuffer(s[v]);s={},r={}}return{bind:a,update:o,dispose:p}}const tv=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let Gn=null;function ev(){return Gn===null&&(Gn=new Ku(tv,16,16,Yi,an),Gn.name="DFG_LUT",Gn.minFilter=Oe,Gn.magFilter=Oe,Gn.wrapS=Dn,Gn.wrapT=Dn,Gn.generateMipmaps=!1,Gn.needsUpdate=!0),Gn}class nv{constructor(t={}){const{canvas:e=xd(),context:i=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:u=!1,outputBufferType:d=xn}=t;this.isWebGLRenderer=!0;let _;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");_=i.getContextAttributes().alpha}else _=a;const M=d,m=new Set([Wl,Vl,Gl]),p=new Set([xn,Kn,dr,Ts,kl,zl]),v=new Uint32Array(4),E=new Int32Array(4),T={textures:[],min:[],max:[],resolution:[]};let w=null,b=null;const g=[],y=[];let I=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=si,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const A=this;let C=!1,N=null,U=null,P=null,B=null;this._outputColorSpace=$e;let V=0,O=0,tt=null,X=-1,j=null;const et=new ye,yt=new ye;let Ft=null;const $=new Lt(0);let gt=0,Mt=e.width,Rt=e.height,_t=1,Bt=null,Te=null;const Pt=new ye(0,0,Mt,Rt),ee=new ye(0,0,Mt,Rt);let re=!1;const Wt=new mr,Be=new Kl;let we=!1,on=!1;const me=new se,zn=new H,De=new ye,Mn={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Sn=!1;function En(){return tt===null?_t:1}let F=i;function yn(S,D){return e.getContext(S,D)}let fe,de,dt,Re,Ct,Nt,R,x,z,it,Q,at,ut,K,Z,lt,L,J,Y,ct,rt,ot,bt;try{const S={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:f};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${Ll}`),e.addEventListener("webglcontextlost",At,!1),e.addEventListener("webglcontextrestored",Ht,!1),e.addEventListener("webglcontextcreationerror",pt,!1),F===null){const D="webgl2";if(F=yn(D,S),F===null)throw yn(D)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Gt()}catch(S){throw e.removeEventListener("webglcontextlost",At,!1),e.removeEventListener("webglcontextrestored",Ht,!1),e.removeEventListener("webglcontextcreationerror",pt,!1),Qt("WebGLRenderer: "+S.message),S}function Gt(){fe=new rg(F),fe.init(),rt=new q_(F,fe),de=new K0(F,fe,t,rt),dt=new W_(F,fe),de.reversedDepthBuffer&&u&&dt.buffers.depth.setReversed(!0),U=F.createFramebuffer(),P=F.createFramebuffer(),B=F.createFramebuffer(),Re=new lg(F),Ct=new P_,Nt=new X_(F,fe,dt,Ct,de,rt,Re),R=new sg(A),x=new hp(F),ot=new q0(F,x),z=new ag(F,x,Re,ot),it=new hg(F,z,x,ot,Re),J=new cg(F,de,Nt),Z=new Z0(Ct),Q=new C_(A,R,fe,de,ot,Z),at=new Q_(A,Ct),ut=new I_,K=new B_(fe),L=new X0(A,R,dt,it,_,l),lt=new V_(A,it,de),bt=new j_(F,Re,de,dt),Y=new Y0(F,fe,Re),ct=new og(F,fe,Re),Re.programs=Q.programs,A.capabilities=de,A.extensions=fe,A.properties=Ct,A.renderLists=ut,A.shadowMap=lt,A.state=dt,A.info=Re}M!==xn&&(I=new fg(M,e.width,e.height,o,s,r));const st=new $_(A,F);this.xr=st,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){const S=fe.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){const S=fe.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return _t},this.setPixelRatio=function(S){S!==void 0&&(_t=S,this.setSize(Mt,Rt,!1))},this.getSize=function(S){return S.set(Mt,Rt)},this.setSize=function(S,D,W=!0){if(st.isPresenting){It("WebGLRenderer: Can't change size while VR device is presenting.");return}Mt=S,Rt=D,e.width=Math.floor(S*_t),e.height=Math.floor(D*_t),W===!0&&(e.style.width=S+"px",e.style.height=D+"px"),I!==null&&I.setSize(e.width,e.height),this.setViewport(0,0,S,D)},this.getDrawingBufferSize=function(S){return S.set(Mt*_t,Rt*_t).floor()},this.setDrawingBufferSize=function(S,D,W){Mt=S,Rt=D,_t=W,e.width=Math.floor(S*W),e.height=Math.floor(D*W),this.setViewport(0,0,S,D)},this.setEffects=function(S){if(M===xn){Qt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(S){for(let D=0;D<S.length;D++)if(S[D].isOutputPass===!0){It("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}I.setEffects(S||[])},this.getCurrentViewport=function(S){return S.copy(et)},this.getViewport=function(S){return S.copy(Pt)},this.setViewport=function(S,D,W,k){S.isVector4?Pt.set(S.x,S.y,S.z,S.w):Pt.set(S,D,W,k),dt.viewport(et.copy(Pt).multiplyScalar(En()).round())},this.getScissor=function(S){return S.copy(ee)},this.setScissor=function(S,D,W,k){S.isVector4?ee.set(S.x,S.y,S.z,S.w):ee.set(S,D,W,k),dt.scissor(yt.copy(ee).multiplyScalar(En()).round())},this.getScissorTest=function(){return re},this.setScissorTest=function(S){dt.setScissorTest(re=S)},this.setOpaqueSort=function(S){Bt=S},this.setTransparentSort=function(S){Te=S},this.getClearColor=function(S){return S.copy(L.getClearColor())},this.setClearColor=function(){L.setClearColor(...arguments)},this.getClearAlpha=function(){return L.getClearAlpha()},this.setClearAlpha=function(){L.setClearAlpha(...arguments)},this.clear=function(S=!0,D=!0,W=!0){let k=0;if(S){let G=!1;if(tt!==null){const ft=tt.texture.format;G=m.has(ft)}if(G){const ft=tt.texture.type,xt=p.has(ft),ht=L.getClearColor(),vt=L.getClearAlpha(),Tt=ht.r,Ot=ht.g,Xt=ht.b;xt?(v[0]=Tt,v[1]=Ot,v[2]=Xt,v[3]=vt,F.clearBufferuiv(F.COLOR,0,v)):(E[0]=Tt,E[1]=Ot,E[2]=Xt,E[3]=vt,F.clearBufferiv(F.COLOR,0,E))}else k|=F.COLOR_BUFFER_BIT}D&&(k|=F.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),W&&(k|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),k!==0&&F.clear(k)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(S){S.setRenderer(this),N=S},this.dispose=function(){e.removeEventListener("webglcontextlost",At,!1),e.removeEventListener("webglcontextrestored",Ht,!1),e.removeEventListener("webglcontextcreationerror",pt,!1),L.dispose(),ut.dispose(),K.dispose(),Nt.dispose(),Ct.dispose(),R.dispose(),it.dispose(),z.dispose(),ot.dispose(),bt.dispose(),Q.dispose(),st.dispose(),st.removeEventListener("sessionstart",rc),st.removeEventListener("sessionend",ac),wi.stop()};function At(S){S.preventDefault(),Mc("WebGLRenderer: Context Lost."),C=!0}function Ht(){Mc("WebGLRenderer: Context Restored."),C=!1;const S=Re.autoReset,D=lt.enabled,W=lt.autoUpdate,k=lt.needsUpdate,G=lt.type;Gt(),Re.autoReset=S,lt.enabled=D,lt.autoUpdate=W,lt.needsUpdate=k,lt.type=G}function pt(S){Qt("WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function ne(S){const D=S.target;D.removeEventListener("dispose",ne),Ne(D)}function Ne(S){li(S),Ct.remove(S)}function li(S){const D=Ct.get(S).programs;D!==void 0&&(D.forEach(function(W){Q.releaseProgram(W)}),S.isShaderMaterial&&Q.releaseShaderCache(S))}this.renderBufferDirect=function(S,D,W,k,G,ft){D===null&&(D=Mn);const xt=G.isMesh&&G.matrixWorld.determinantAffine()<0,ht=Of(S,D,W,k,G);dt.setMaterial(k,xt);let vt=W.index,Tt=1;if(k.wireframe===!0){if(vt=z.getWireframeAttribute(W),vt===void 0)return;Tt=2}const Ot=W.drawRange,Xt=W.attributes.position;let St=Ot.start*Tt,qt=(Ot.start+Ot.count)*Tt;ft!==null&&(St=Math.max(St,ft.start*Tt),qt=Math.min(qt,(ft.start+ft.count)*Tt)),vt!==null?(St=Math.max(St,0),qt=Math.min(qt,vt.count)):Xt!=null&&(St=Math.max(St,0),qt=Math.min(qt,Xt.count));const be=qt-St;if(be<0||be===1/0)return;ot.setup(G,k,ht,W,vt);let le,ae=Y;if(vt!==null&&(le=x.get(vt),ae=ct,ae.setIndex(le)),G.isMesh)k.wireframe===!0?(dt.setLineWidth(k.wireframeLinewidth*En()),ae.setMode(F.LINES)):ae.setMode(F.TRIANGLES);else if(G.isLine){let We=k.linewidth;We===void 0&&(We=1),dt.setLineWidth(We*En()),G.isLineSegments?ae.setMode(F.LINES):G.isLineLoop?ae.setMode(F.LINE_LOOP):ae.setMode(F.LINE_STRIP)}else G.isPoints?ae.setMode(F.POINTS):G.isSprite&&ae.setMode(F.TRIANGLES);if(G.isBatchedMesh)if(fe.get("WEBGL_multi_draw"))ae.renderMultiDraw(G._multiDrawStarts,G._multiDrawCounts,G._multiDrawCount);else{const We=G._multiDrawStarts,Et=G._multiDrawCounts,Qe=G._multiDrawCount,Jt=vt?x.get(vt).bytesPerElement:1,Ri=Ct.get(k).currentProgram.getUniforms();for(let Xe=0;Xe<Qe;Xe++)Ri.setValue(F,"_gl_DrawID",Xe),ae.render(We[Xe]/Jt,Et[Xe])}else if(G.isInstancedMesh)ae.renderInstances(St,be,G.count);else if(W.isInstancedBufferGeometry){const We=W._maxInstanceCount!==void 0?W._maxInstanceCount:1/0,Et=Math.min(W.instanceCount,We);ae.renderInstances(St,be,Et)}else ae.render(St,be)};function sc(S,D,W,k){N!==null&&S.isNodeMaterial&&N.setObject(k,S),we===!0&&Z.setState(S,W,!1),S.transparent===!0&&S.side===qn&&S.forceSinglePass===!1?(S.side=rn,S.needsUpdate=!0,Us(S,D,k),S.side=qi,S.needsUpdate=!0,Us(S,D,k),S.side=qn):Us(S,D,k)}this.compile=function(S,D,W=null){W===null&&(W=S),N!==null&&N.renderStart(S,D,W),b=K.get(W),b.init(D),y.push(b),W.traverseVisible(function(G){G.isLight&&G.layers.test(D.layers)&&(b.pushLight(G),G.castShadow&&b.pushShadow(G))}),S!==W&&S.traverseVisible(function(G){G.isLight&&G.layers.test(D.layers)&&(b.pushLight(G),G.castShadow&&b.pushShadow(G))}),b.setupLights(),N!==null&&N.updateLights(b.state.lightsArray),on=this.localClippingEnabled,we=Z.init(this.clippingPlanes,on),we===!0&&Z.setGlobalState(this.clippingPlanes,D),N!==null&&lt.render(b.state.shadowsArray,W,D);const k=new Set;return S.traverse(function(G){if(!(G.isMesh||G.isPoints||G.isLine||G.isSprite))return;const ft=G.material;if(ft)if(Array.isArray(ft))for(let xt=0;xt<ft.length;xt++){const ht=ft[xt];sc(ht,W,D,G),k.add(ht)}else sc(ft,W,D,G),k.add(ft)}),b=y.pop(),N!==null&&N.renderEnd(),k},this.compileAsync=function(S,D,W=null){const k=this.compile(S,D,W);return new Promise(G=>{function ft(){if(k.forEach(function(xt){const vt=Ct.get(xt).currentProgram;(vt===void 0||vt.isReady())&&k.delete(xt)}),k.size===0){G(S);return}setTimeout(ft,10)}fe.get("KHR_parallel_shader_compile")!==null?ft():setTimeout(ft,10)})};let ka=null;function Uf(S){ka&&ka(S)}function rc(){wi.stop()}function ac(){wi.start()}const wi=new nf;wi.setAnimationLoop(Uf),typeof self<"u"&&wi.setContext(self),this.setAnimationLoop=function(S){ka=S,st.setAnimationLoop(S),S===null?wi.stop():wi.start()},st.addEventListener("sessionstart",rc),st.addEventListener("sessionend",ac),this.render=function(S,D){if(D!==void 0&&D.isCamera!==!0){Qt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(C===!0)return;N!==null&&N.renderStart(S,D);const W=st.enabled===!0&&st.isPresenting===!0,k=I!==null&&(tt===null||W)&&I.begin(A,tt);if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),D.parent===null&&D.matrixWorldAutoUpdate===!0&&D.updateMatrixWorld(),st.enabled===!0&&st.isPresenting===!0&&(I===null||I.isCompositing()===!1)&&(st.cameraAutoUpdate===!0&&st.updateCamera(D),D=st.getCamera()),S.isScene===!0&&S.onBeforeRender(A,S,D,tt),b=K.get(S,y.length),b.init(D),b.state.textureUnits=Nt.getTextureUnits(),y.push(b),me.multiplyMatrices(D.projectionMatrix,D.matrixWorldInverse),D.isArrayCamera?Be.setFromArrayCamera(D):Wt.setFromProjectionMatrix(me,Un,D.reversedDepth),on=this.localClippingEnabled,we=Z.init(this.clippingPlanes,on),w=ut.get(S,g.length),w.init(),g.push(w),this.info.render.frame++,st.enabled===!0&&st.isPresenting===!0){const xt=A.xr.getDepthSensingMesh();xt!==null&&za(xt,D,-1/0,A.sortObjects)}za(S,D,0,A.sortObjects),w.finish(),N!==null&&N.updateLights(b.state.lightsArray),A.sortObjects===!0&&w.sort(Bt,Te),Sn=st.enabled===!1||st.isPresenting===!1||st.hasDepthSensing()===!1,Sn&&L.addToRenderList(w,S),this.info.autoReset===!0&&this.info.reset(),we===!0&&Z.beginShadows();const G=b.state.shadowsArray;if(lt.render(G,S,D),we===!0&&Z.endShadows(),(k&&I.hasRenderPass())===!1){const xt=w.opaque,ht=w.transmissive;if(b.setupLights(),D.isArrayCamera){const vt=D.cameras;if(ht.length>0)for(let Tt=0,Ot=vt.length;Tt<Ot;Tt++){const Xt=vt[Tt];lc(xt,ht,S,Xt)}Sn&&L.render(S);for(let Tt=0,Ot=vt.length;Tt<Ot;Tt++){const Xt=vt[Tt];oc(w,S,Xt,Xt.viewport)}}else ht.length>0&&lc(xt,ht,S,D),Sn&&L.render(S),oc(w,S,D)}tt!==null&&O===0&&(Nt.updateMultisampleRenderTarget(tt),Nt.updateRenderTargetMipmap(tt)),k&&I.end(A),S.isScene===!0&&S.onAfterRender(A,S,D),ot.resetDefaultState(),X=-1,j=null,y.pop(),y.length>0?(b=y[y.length-1],Nt.setTextureUnits(b.state.textureUnits),we===!0&&Z.setGlobalState(A.clippingPlanes,b.state.camera)):b=null,g.pop(),g.length>0?w=g[g.length-1]:w=null,N!==null&&N.renderEnd()};function za(S,D,W,k){if(S.visible===!1)return;if(S.layers.test(D.layers)){if(S.isGroup)W=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(D);else if(S.isLight)b.pushLight(S),S.castShadow&&b.pushShadow(S);else if(S.isSprite){const xt=D.isArrayCamera?Be:Wt;if(!S.frustumCulled||S.intersectsFrustum(xt)){k&&De.setFromMatrixPosition(S.matrixWorld).applyMatrix4(me);const ht=it.update(S),vt=S.material;vt.visible&&w.push(S,ht,vt,W,De.z,null,D)}}else if(S.isMesh||S.isLine||S.isPoints){const xt=D.isArrayCamera?Be:Wt;if(!S.frustumCulled||S.intersectsFrustum(xt)){const ht=it.update(S),vt=S.material;if(k&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),De.copy(S.boundingSphere.center)):(ht.boundingSphere===null&&ht.computeBoundingSphere(),De.copy(ht.boundingSphere.center)),De.applyMatrix4(S.matrixWorld).applyMatrix4(me)),Array.isArray(vt)){const Tt=ht.groups;for(let Ot=0,Xt=Tt.length;Ot<Xt;Ot++){const St=Tt[Ot],qt=vt[St.materialIndex];qt&&qt.visible&&w.push(S,ht,qt,W,De.z,St,D)}}else vt.visible&&w.push(S,ht,vt,W,De.z,null,D)}}}const ft=S.children;for(let xt=0,ht=ft.length;xt<ht;xt++)za(ft[xt],D,W,k)}function oc(S,D,W,k){const{opaque:G,transmissive:ft,transparent:xt}=S;b.setupLightsView(W),we===!0&&Z.setGlobalState(A.clippingPlanes,W),k&&dt.viewport(et.copy(k)),G.length>0&&yr(G,D,W),ft.length>0&&yr(ft,D,W),xt.length>0&&yr(xt,D,W),dt.buffers.depth.setTest(!0),dt.buffers.depth.setMask(!0),dt.buffers.color.setMask(!0),dt.setPolygonOffset(!1)}function lc(S,D,W,k){if((W.isScene===!0?W.overrideMaterial:null)!==null)return;if(b.state.transmissionRenderTarget[k.id]===void 0){const St=fe.has("EXT_color_buffer_half_float")||fe.has("EXT_color_buffer_float");b.state.transmissionRenderTarget[k.id]=new pn(1,1,{generateMipmaps:!0,type:St?an:xn,minFilter:xi,samples:Math.max(4,de.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Yt.workingColorSpace})}const ft=b.state.transmissionRenderTarget[k.id],xt=k.viewport||et;ft.setSize(xt.z*A.transmissionResolutionScale,xt.w*A.transmissionResolutionScale);const ht=A.getRenderTarget(),vt=A.getActiveCubeFace(),Tt=A.getActiveMipmapLevel();A.setRenderTarget(ft),A.getClearColor($),gt=A.getClearAlpha(),gt<1&&A.setClearColor(16777215,.5),A.clear(),Sn&&L.render(W);const Ot=A.toneMapping;A.toneMapping=si;const Xt=k.viewport;if(k.viewport!==void 0&&(k.viewport=void 0),b.setupLightsView(k),we===!0&&Z.setGlobalState(A.clippingPlanes,k),yr(S,W,k),Nt.updateMultisampleRenderTarget(ft),Nt.updateRenderTargetMipmap(ft),fe.has("WEBGL_multisampled_render_to_texture")===!1){let St=!1;for(let qt=0,be=D.length;qt<be;qt++){const le=D[qt],{object:ae,geometry:We,material:Et,group:Qe}=le;if(Et.side===qn&&ae.layers.test(k.layers)){const Jt=Et.side;Et.side=rn,Et.needsUpdate=!0,cc(ae,W,k,We,Et,Qe),Et.side=Jt,Et.needsUpdate=!0,St=!0}}St===!0&&(Nt.updateMultisampleRenderTarget(ft),Nt.updateRenderTargetMipmap(ft))}A.setRenderTarget(ht,vt,Tt),A.setClearColor($,gt),Xt!==void 0&&(k.viewport=Xt),A.toneMapping=Ot}function yr(S,D,W){const k=D.isScene===!0?D.overrideMaterial:null;for(let G=0,ft=S.length;G<ft;G++){const xt=S[G],{object:ht,geometry:vt,group:Tt}=xt;let Ot=xt.material;Ot.allowOverride===!0&&k!==null&&(Ot=k),ht.layers.test(W.layers)&&cc(ht,D,W,vt,Ot,Tt)}}function cc(S,D,W,k,G,ft){N!==null&&G.isNodeMaterial&&N.setObject(S,G),S.onBeforeRender(A,D,W,k,G,ft),S.modelViewMatrix.multiplyMatrices(W.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),G.onBeforeRender(A,D,W,k,S,ft),G.transparent===!0&&G.side===qn&&G.forceSinglePass===!1?(G.side=rn,G.needsUpdate=!0,A.renderBufferDirect(W,D,k,G,S,ft),G.side=qi,G.needsUpdate=!0,A.renderBufferDirect(W,D,k,G,S,ft),G.side=qn):A.renderBufferDirect(W,D,k,G,S,ft),S.onAfterRender(A,D,W,k,G,ft)}function hc(S){let D=0;for(const W of S)W.texture!==null&&D++;return D}function Us(S,D,W){D.isScene!==!0&&(D=Mn);const k=Ct.get(S),G=b.state.lights,ft=b.state.shadowsArray,xt=G.state.version,ht=Q.getParameters(S,G.state,ft,D,W,b.state.lightProbeGridArray),vt=Q.getProgramCacheKey(ht);let Tt=k.programs;k.environment=S.isMeshStandardMaterial||S.isMeshLambertMaterial||S.isMeshPhongMaterial?D.environment:null,k.fog=D.fog;const Ot=S.isMeshStandardMaterial||S.isMeshLambertMaterial&&!S.envMap||S.isMeshPhongMaterial&&!S.envMap;k.envMap=R.get(S.envMap||k.environment,Ot),k.envMapRotation=k.environment!==null&&S.envMap===null?D.environmentRotation:S.envMapRotation,Tt===void 0&&(S.addEventListener("dispose",ne),Tt=new Map,k.programs=Tt,k.programVariants=new Map);let Xt=Tt.get(vt);if(Xt!==void 0){if(k.currentProgram===Xt&&k.lightsStateVersion===xt)return fc(S,ht),Xt}else ht.uniforms=Q.getUniforms(S),N!==null&&S.isNodeMaterial&&N.build(S,W,ht),S.onBeforeCompile(ht,A),Xt=Q.acquireProgram(ht,vt),Tt.set(vt,Xt),k.uniforms=ht.uniforms;const St=k.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(St.clippingPlanes=Z.uniform),fc(S,ht),k.needsLights=kf(S),k.lightsStateVersion=xt,k.needsLights&&(St.ambientLightColor.value=G.state.ambient,St.lightProbe.value=G.state.probe,St.sunLights.value=G.state.sun,St.sunLightShadows.value=G.state.sunShadow,St.directionalLights.value=G.state.directional,St.directionalLightShadows.value=G.state.directionalShadow,St.spotLights.value=G.state.spot,St.spotLightShadows.value=G.state.spotShadow,St.rectAreaLights.value=G.state.rectArea,St.ltc_1.value=G.state.rectAreaLTC1,St.ltc_2.value=G.state.rectAreaLTC2,St.pointLights.value=G.state.point,St.pointLightShadows.value=G.state.pointShadow,St.hemisphereLights.value=G.state.hemi,St.sunShadowMatrix.value=G.state.sunShadowMatrix,St.sunShadowCascade.value=G.state.sunShadowCascade,St.directionalShadowMatrix.value=G.state.directionalShadowMatrix,St.spotLightMatrix.value=G.state.spotLightMatrix,St.spotLightMap.value=G.state.spotLightMap,St.pointShadowMatrix.value=G.state.pointShadowMatrix),k.numLightProbeGrids=hc(b.state.lightProbeGridArray),k.currentProgram=Xt,k.uniformsList=null,Xt}function Ff(S,D,W,k,G){const ft=Ct.get(S),xt=ft.currentProgram.id+","+k+","+G;let ht=ft.programVariants.get(xt);return ht===void 0?(ht=Us(S,D,W),ft.programVariants.set(xt,ht)):(ft.currentProgram=ht,ft.uniformsList=null,ft.outputColorSpace=k,ft.toneMapping=G),ht}function uc(S){if(S.uniformsList===null){const D=S.currentProgram.getUniforms();S.uniformsList=pa.seqWithValue(D.seq,S.uniforms)}return S.uniformsList}function fc(S,D){const W=Ct.get(S);W.outputColorSpace=D.outputColorSpace,W.batching=D.batching,W.batchingColor=D.batchingColor,W.instancing=D.instancing,W.instancingColor=D.instancingColor,W.instancingMorph=D.instancingMorph,W.skinning=D.skinning,W.morphTargets=D.morphTargets,W.morphNormals=D.morphNormals,W.morphColors=D.morphColors,W.morphTargetsCount=D.morphTargetsCount,W.numClippingPlanes=D.numClippingPlanes,W.numIntersection=D.numClipIntersection,W.vertexAlphas=D.vertexAlphas,W.vertexTangents=D.vertexTangents,W.toneMapping=D.toneMapping}function Of(S,D,W,k,G){D.isScene!==!0&&(D=Mn),Nt.resetTextureUnits();const ft=D.fog,xt=k.isMeshStandardMaterial||k.isMeshLambertMaterial||k.isMeshPhongMaterial?D.environment:null,ht=tt===null?A.outputColorSpace:tt.isXRRenderTarget===!0?tt.texture.colorSpace:Yt.workingColorSpace,vt=k.isMeshStandardMaterial||k.isMeshLambertMaterial&&!k.envMap||k.isMeshPhongMaterial&&!k.envMap,Tt=R.get(k.envMap||xt,vt),Ot=k.vertexColors===!0&&!!W.attributes.color&&W.attributes.color.itemSize===4,Xt=!!W.attributes.tangent&&(!!k.normalMap||k.anisotropy>0),St=!!W.morphAttributes.position,qt=!!W.morphAttributes.normal,be=!!W.morphAttributes.color;let le=si;k.toneMapped&&(tt===null||tt.isXRRenderTarget===!0)&&(le=A.toneMapping);const ae=W.morphAttributes.position||W.morphAttributes.normal||W.morphAttributes.color,We=ae!==void 0?ae.length:0,Et=Ct.get(k),Qe=b.state.lights;if(we===!0&&(on===!0||S!==j)){const ge=S===j&&k.id===X;Z.setState(k,S,ge)}let Jt=!1,Ri=!1;k.version===Et.__version?Et.needsLights&&Et.lightsStateVersion!==Qe.state.version||G.isBatchedMesh&&Et.batching===!1||!G.isBatchedMesh&&Et.batching===!0||G.isBatchedMesh&&Et.batchingColor===!0&&G._colorsTexture===null||G.isBatchedMesh&&Et.batchingColor===!1&&G._colorsTexture!==null||G.isInstancedMesh&&Et.instancing===!1||!G.isInstancedMesh&&Et.instancing===!0||G.isSkinnedMesh&&Et.skinning===!1||!G.isSkinnedMesh&&Et.skinning===!0||G.isInstancedMesh&&Et.instancingColor===!0&&G.instanceColor===null||G.isInstancedMesh&&Et.instancingColor===!1&&G.instanceColor!==null||G.isInstancedMesh&&Et.instancingMorph===!0&&G.morphTexture===null||G.isInstancedMesh&&Et.instancingMorph===!1&&G.morphTexture!==null||Et.envMap!==Tt||k.fog===!0&&Et.fog!==ft||Et.numClippingPlanes!==void 0&&(Et.numClippingPlanes!==Z.numPlanes||Et.numIntersection!==Z.numIntersection)||Et.vertexAlphas!==Ot||Et.vertexTangents!==Xt||Et.morphTargets!==St||Et.morphNormals!==qt||Et.morphColors!==be||Et.morphTargetsCount!==We||Et.numLightProbeGrids!==hc(b.state.lightProbeGridArray)?Jt=!0:(Et.outputColorSpace!==ht||Et.toneMapping!==le)&&(Ri=!0):(Jt=!0,Et.__version=k.version);let Xe=Et.currentProgram;(Jt===!0||Ri===!0)&&(Xe=Ri===!0?Ff(k,D,G,ht,le):Us(k,D,G),N&&k.isNodeMaterial&&N.onUpdateProgram(k,Xe,Et));let Tr=!1,ci=!1,Ci=!1;const $t=Xe.getUniforms(),ke=Et.uniforms;if(dt.useProgram(Xe.program)&&(Tr=!0,ci=!0,Ci=!0),k.id!==X&&(X=k.id,ci=!0),Tr||j!==S){dt.buffers.depth.getReversed()&&S.reversedDepth!==!0&&(S._reversedDepth=!0,S.updateProjectionMatrix()),$t.setValue(F,"projectionMatrix",S.projectionMatrix),$t.setValue(F,"viewMatrix",S.matrixWorldInverse);const Ue=$t.map.cameraPosition;Ue!==void 0&&Ue.setValue(F,zn.setFromMatrixPosition(S.matrixWorld)),de.logarithmicDepthBuffer&&$t.setValue(F,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(k.isMeshPhongMaterial||k.isMeshToonMaterial||k.isMeshLambertMaterial||k.isMeshBasicMaterial||k.isMeshStandardMaterial||k.isShaderMaterial)&&$t.setValue(F,"isOrthographic",S.isOrthographicCamera===!0),j!==S&&(j=S,ci=!0,Ci=!0)}if(Et.needsLights&&(Qe.state.sunShadowMap.length>0&&$t.setValue(F,"sunShadowMap",Qe.state.sunShadowMap,Nt),Qe.state.directionalShadowMap.length>0&&$t.setValue(F,"directionalShadowMap",Qe.state.directionalShadowMap,Nt),Qe.state.spotShadowMap.length>0&&$t.setValue(F,"spotShadowMap",Qe.state.spotShadowMap,Nt),Qe.state.pointShadowMap.length>0&&$t.setValue(F,"pointShadowMap",Qe.state.pointShadowMap,Nt)),G.isSkinnedMesh){$t.setOptional(F,G,"bindMatrix"),$t.setOptional(F,G,"bindMatrixInverse");const ge=G.skeleton;ge&&(ge.boneTexture===null&&ge.computeBoneTexture(),$t.setValue(F,"boneTexture",ge.boneTexture,Nt))}G.isBatchedMesh&&($t.setOptional(F,G,"batchingTexture"),$t.setValue(F,"batchingTexture",G._matricesTexture,Nt),$t.setOptional(F,G,"batchingIdTexture"),$t.setValue(F,"batchingIdTexture",G._indirectTexture,Nt),$t.setOptional(F,G,"batchingColorTexture"),G._colorsTexture!==null&&$t.setValue(F,"batchingColorTexture",G._colorsTexture,Nt));const An=W.morphAttributes;if((An.position!==void 0||An.normal!==void 0||An.color!==void 0)&&J.update(G,W,Xe),(ci||Et.receiveShadow!==G.receiveShadow)&&(Et.receiveShadow=G.receiveShadow,$t.setValue(F,"receiveShadow",G.receiveShadow)),(k.isMeshStandardMaterial||k.isMeshLambertMaterial||k.isMeshPhongMaterial)&&k.envMap===null&&D.environment!==null&&(ke.envMapIntensity.value=D.environmentIntensity),ke.dfgLUT!==void 0&&(ke.dfgLUT.value=ev()),ci){if($t.setValue(F,"toneMappingExposure",A.toneMappingExposure),Et.needsLights&&Bf(ke,Ci),ft&&k.fog===!0&&at.refreshFogUniforms(ke,ft),at.refreshMaterialUniforms(ke,k,_t,Rt,b.state.transmissionRenderTarget[S.id]),Et.needsLights&&Et.numLightProbeGrids>0){const ge=T;let Ue=0;for(const Zn of b.state.lightProbeGridArray)Zn.texture!==null&&(ge.textures[Ue]=Zn.texture,ge.min[Ue]=Zn.boundingBox.min,ge.max[Ue]=Zn.boundingBox.max,ge.resolution[Ue]=Zn.resolution,Ue++);for(const Zn in ge)ge[Zn].length=Ue;ke.probesSH.value=ge.textures,ke.probesMin.value=ge.min,ke.probesMax.value=ge.max,ke.probesResolution.value=ge.resolution}pa.upload(F,uc(Et),ke,Nt)}if(k.isShaderMaterial&&k.uniformsNeedUpdate===!0&&(pa.upload(F,uc(Et),ke,Nt),k.uniformsNeedUpdate=!1),k.isSpriteMaterial&&$t.setValue(F,"center",G.center),$t.setValue(F,"modelViewMatrix",G.modelViewMatrix),$t.setValue(F,"normalMatrix",G.normalMatrix),$t.setValue(F,"modelMatrix",G.matrixWorld),k.uniformsGroups!==void 0){const ge=k.uniformsGroups;for(let Ue=0,Zn=ge.length;Ue<Zn;Ue++){const pc=ge[Ue];bt.update(pc,Xe),bt.bind(pc,Xe)}}return Xe}function Bf(S,D){S.ambientLightColor.needsUpdate=D,S.lightProbe.needsUpdate=D,S.sunLights.needsUpdate=D,S.sunLightShadows.needsUpdate=D,S.directionalLights.needsUpdate=D,S.directionalLightShadows.needsUpdate=D,S.pointLights.needsUpdate=D,S.pointLightShadows.needsUpdate=D,S.spotLights.needsUpdate=D,S.spotLightShadows.needsUpdate=D,S.rectAreaLights.needsUpdate=D,S.hemisphereLights.needsUpdate=D}function kf(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return V},this.getActiveMipmapLevel=function(){return O},this.getRenderTarget=function(){return tt},this.setRenderTargetTextures=function(S,D,W){const k=Ct.get(S);k.__autoAllocateDepthBuffer=S.resolveDepthBuffer===!1,k.__autoAllocateDepthBuffer===!1&&(k.__useRenderToTexture=!1),Ct.get(S.texture).__webglTexture=D,Ct.get(S.depthTexture).__webglTexture=k.__autoAllocateDepthBuffer?void 0:W,k.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(S,D){const W=Ct.get(S);W.__webglFramebuffer=D,W.__useDefaultFramebuffer=D===void 0},this.setRenderTarget=function(S,D=0,W=0){tt=S,V=D,O=W;let k=null,G=!1,ft=!1;if(S){const ht=Ct.get(S);if(ht.__useDefaultFramebuffer!==void 0){dt.bindFramebuffer(F.FRAMEBUFFER,ht.__webglFramebuffer),et.copy(S.viewport),yt.copy(S.scissor),Ft=S.scissorTest,dt.viewport(et),dt.scissor(yt),dt.setScissorTest(Ft),X=-1;return}else if(ht.__webglFramebuffer===void 0)Nt.setupRenderTarget(S);else if(ht.__hasExternalTextures)Nt.rebindTextures(S,Ct.get(S.texture).__webglTexture,Ct.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){const Ot=S.depthTexture;if(ht.__boundDepthTexture!==Ot){if(Ot!==null&&Ct.has(Ot)&&(S.width!==Ot.image.width||S.height!==Ot.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Nt.setupDepthRenderbuffer(S)}}const vt=S.texture;(vt.isData3DTexture||vt.isDataArrayTexture||vt.isCompressedArrayTexture)&&(ft=!0);const Tt=Ct.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(Tt[D])?k=Tt[D][W]:k=Tt[D],G=!0):S.samples>0&&Nt.useMultisampledRTT(S)===!1?k=Ct.get(S).__webglMultisampledFramebuffer:Array.isArray(Tt)?k=Tt[W]:k=Tt,et.copy(S.viewport),yt.copy(S.scissor),Ft=S.scissorTest}else et.copy(Pt).multiplyScalar(_t).floor(),yt.copy(ee).multiplyScalar(_t).floor(),Ft=re;if(W!==0&&(k=U),dt.bindFramebuffer(F.FRAMEBUFFER,k)&&dt.drawBuffers(S,k),dt.viewport(et),dt.scissor(yt),dt.setScissorTest(Ft),G){const ht=Ct.get(S.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+D,ht.__webglTexture,W)}else if(ft){const ht=D;for(let vt=0;vt<S.textures.length;vt++){const Tt=Ct.get(S.textures[vt]);F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0+vt,Tt.__webglTexture,W,ht)}}else if(S!==null&&W!==0){const ht=Ct.get(S.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,ht.__webglTexture,W)}X=-1};function dc(S){const D=Ct.get(S);return(D.__readFormat!==S.format||D.__readType!==S.type)&&(D.__readFormat=S.format,D.__readType=S.type,D.__formatReadable=de.textureFormatReadable(S.format),D.__typeReadable=de.textureTypeReadable(S.type)),D}this.readRenderTargetPixels=function(S,D,W,k,G,ft,xt,ht=0){if(!(S&&S.isWebGLRenderTarget)){Qt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let vt=Ct.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&xt!==void 0&&(vt=vt[xt],Array.isArray(vt)&&(vt=vt[0])),vt){dt.bindFramebuffer(F.FRAMEBUFFER,vt);try{const Tt=S.textures[ht],Ot=Tt.format,Xt=Tt.type;S.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+ht);const St=dc(Tt);if(St.__formatReadable===!1){Qt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(St.__typeReadable===!1){Qt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}D>=0&&D<=S.width-k&&W>=0&&W<=S.height-G&&F.readPixels(D,W,k,G,rt.convert(Ot),rt.convert(Xt),ft)}finally{const Tt=tt!==null?Ct.get(tt).__webglFramebuffer:null;dt.bindFramebuffer(F.FRAMEBUFFER,Tt)}}},this.readRenderTargetPixelsAsync=async function(S,D,W,k,G,ft,xt,ht=0){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let vt=Ct.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&xt!==void 0&&(vt=vt[xt],Array.isArray(vt)&&(vt=vt[0])),vt)if(D>=0&&D<=S.width-k&&W>=0&&W<=S.height-G){dt.bindFramebuffer(F.FRAMEBUFFER,vt);const Tt=S.textures[ht],Ot=Tt.format,Xt=Tt.type;S.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+ht);const St=dc(Tt);if(St.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(St.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const qt=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,qt),F.bufferData(F.PIXEL_PACK_BUFFER,ft.byteLength,F.STREAM_READ),F.readPixels(D,W,k,G,rt.convert(Ot),rt.convert(Xt),0),F.bindBuffer(F.PIXEL_PACK_BUFFER,null);const be=tt!==null?Ct.get(tt).__webglFramebuffer:null;dt.bindFramebuffer(F.FRAMEBUFFER,be);const le=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await Md(F,le,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,qt),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,ft),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),F.deleteBuffer(qt),F.deleteSync(le),ft}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(S,D=null,W=0){const k=Math.pow(2,-W),G=Math.floor(S.image.width*k),ft=Math.floor(S.image.height*k),xt=D!==null?D.x:0,ht=D!==null?D.y:0;Nt.setTexture2D(S,0),F.copyTexSubImage2D(F.TEXTURE_2D,W,0,0,xt,ht,G,ft),dt.unbindTexture()},this.copyTextureToTexture=function(S,D,W=null,k=null,G=0,ft=0){let xt,ht,vt,Tt,Ot,Xt,St,qt,be;const le=S.isCompressedTexture?S.mipmaps[ft]:S.image;if(W!==null)xt=W.max.x-W.min.x,ht=W.max.y-W.min.y,vt=W.isBox3?W.max.z-W.min.z:1,Tt=W.min.x,Ot=W.min.y,Xt=W.isBox3?W.min.z:0;else{const $t=Math.pow(2,-G);xt=Math.floor(le.width*$t),ht=Math.floor(le.height*$t),S.isDataArrayTexture?vt=le.depth:S.isData3DTexture?vt=Math.floor(le.depth*$t):vt=1,Tt=0,Ot=0,Xt=0}k!==null?(St=k.x,qt=k.y,be=k.z):(St=0,qt=0,be=0);const ae=rt.convert(D.format),We=rt.convert(D.type);let Et;D.isData3DTexture?(Nt.setTexture3D(D,0),Et=F.TEXTURE_3D):D.isDataArrayTexture||D.isCompressedArrayTexture?(Nt.setTexture2DArray(D,0),Et=F.TEXTURE_2D_ARRAY):(Nt.setTexture2D(D,0),Et=F.TEXTURE_2D),dt.activeTexture(F.TEXTURE0),dt.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,D.flipY),dt.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,D.premultiplyAlpha),dt.pixelStorei(F.UNPACK_ALIGNMENT,D.unpackAlignment);const Qe=dt.getParameter(F.UNPACK_ROW_LENGTH),Jt=dt.getParameter(F.UNPACK_IMAGE_HEIGHT),Ri=dt.getParameter(F.UNPACK_SKIP_PIXELS),Xe=dt.getParameter(F.UNPACK_SKIP_ROWS),Tr=dt.getParameter(F.UNPACK_SKIP_IMAGES);dt.pixelStorei(F.UNPACK_ROW_LENGTH,le.width),dt.pixelStorei(F.UNPACK_IMAGE_HEIGHT,le.height),dt.pixelStorei(F.UNPACK_SKIP_PIXELS,Tt),dt.pixelStorei(F.UNPACK_SKIP_ROWS,Ot),dt.pixelStorei(F.UNPACK_SKIP_IMAGES,Xt);const ci=S.isDataArrayTexture||S.isData3DTexture,Ci=D.isDataArrayTexture||D.isData3DTexture;if(S.isDepthTexture){const $t=Ct.get(S),ke=Ct.get(D),An=Ct.get($t.__renderTarget),ge=Ct.get(ke.__renderTarget);dt.bindFramebuffer(F.READ_FRAMEBUFFER,An.__webglFramebuffer),dt.bindFramebuffer(F.DRAW_FRAMEBUFFER,ge.__webglFramebuffer);for(let Ue=0;Ue<vt;Ue++)ci&&(F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,Ct.get(S).__webglTexture,G,Xt+Ue),F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,Ct.get(D).__webglTexture,ft,be+Ue)),F.blitFramebuffer(Tt,Ot,Tt+xt,Ot+ht,St,qt,St+xt,qt+ht,F.DEPTH_BUFFER_BIT,F.NEAREST);dt.bindFramebuffer(F.READ_FRAMEBUFFER,null),dt.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else if(G!==0||S.isRenderTargetTexture||Ct.has(S)){const $t=Ct.get(S),ke=Ct.get(D);dt.bindFramebuffer(F.READ_FRAMEBUFFER,P),dt.bindFramebuffer(F.DRAW_FRAMEBUFFER,B);for(let An=0;An<vt;An++)ci?F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,$t.__webglTexture,G,Xt+An):F.framebufferTexture2D(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,$t.__webglTexture,G),Ci?F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,ke.__webglTexture,ft,be+An):F.framebufferTexture2D(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,ke.__webglTexture,ft),G!==0?F.blitFramebuffer(Tt,Ot,Tt+xt,Ot+ht,St,qt,St+xt,qt+ht,F.COLOR_BUFFER_BIT,F.NEAREST):Ci?F.copyTexSubImage3D(Et,ft,St,qt,be+An,Tt,Ot,xt,ht):F.copyTexSubImage2D(Et,ft,St,qt,Tt,Ot,xt,ht);dt.bindFramebuffer(F.READ_FRAMEBUFFER,null),dt.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else Ci?S.isDataTexture||S.isData3DTexture?F.texSubImage3D(Et,ft,St,qt,be,xt,ht,vt,ae,We,le.data):D.isCompressedArrayTexture?F.compressedTexSubImage3D(Et,ft,St,qt,be,xt,ht,vt,ae,le.data):F.texSubImage3D(Et,ft,St,qt,be,xt,ht,vt,ae,We,le):S.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,ft,St,qt,xt,ht,ae,We,le.data):S.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,ft,St,qt,le.width,le.height,ae,le.data):F.texSubImage2D(F.TEXTURE_2D,ft,St,qt,xt,ht,ae,We,le);dt.pixelStorei(F.UNPACK_ROW_LENGTH,Qe),dt.pixelStorei(F.UNPACK_IMAGE_HEIGHT,Jt),dt.pixelStorei(F.UNPACK_SKIP_PIXELS,Ri),dt.pixelStorei(F.UNPACK_SKIP_ROWS,Xe),dt.pixelStorei(F.UNPACK_SKIP_IMAGES,Tr),ft===0&&D.generateMipmaps===!0&&D.mipmapsAutoUpdate===!0&&F.generateMipmap(Et),dt.unbindTexture()},this.initRenderTarget=function(S){Ct.get(S).__webglFramebuffer===void 0&&Nt.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?Nt.setTextureCube(S,0):S.isData3DTexture?Nt.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?Nt.setTexture2DArray(S,0):Nt.setTexture2D(S,0),dt.unbindTexture()},this.resetState=function(){V=0,O=0,tt=null,dt.reset(),ot.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Un}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const e=this.getContext();e.drawingBufferColorSpace=Yt._getDrawingBufferColorSpace(t),e.unpackColorSpace=Yt._getUnpackColorSpace()}}const ma={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class Ps{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const iv=new Jl(-1,1,1,-1,0,1);class sv extends mn{constructor(){super(),this.setAttribute("position",new Me([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Me([0,2,0,0,2,0],2))}}const rv=new sv;class Ql{constructor(t){this._mesh=new Je(rv,t)}dispose(){this._mesh.geometry.dispose()}render(t){t.render(this._mesh,iv)}get material(){return this._mesh.material}set material(t){this._mesh.material=t}}class av extends Ps{constructor(t,e="tDiffuse"){super(),this.textureID=e,this.uniforms=null,this.material=null,t instanceof nn?(this.uniforms=t.uniforms,this.material=t):t&&(this.uniforms=gr.clone(t.uniforms),this.material=new nn({name:t.name!==void 0?t.name:"unspecified",defines:Object.assign({},t.defines),uniforms:this.uniforms,vertexShader:t.vertexShader,fragmentShader:t.fragmentShader})),this._fsQuad=new Ql(this.material)}render(t,e,i){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=i.texture),this._fsQuad.material=this.material,this.renderToScreen?(t.setRenderTarget(null),this._fsQuad.render(t)):(t.setRenderTarget(e),this.clear&&t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil),this._fsQuad.render(t))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class uh extends Ps{constructor(t,e){super(),this.scene=t,this.camera=e,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(t,e,i){const s=t.getContext(),r=t.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let a,o;this.inverse?(a=0,o=1):(a=1,o=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),r.buffers.stencil.setFunc(s.ALWAYS,a,4294967295),r.buffers.stencil.setClear(o),r.buffers.stencil.setLocked(!0),t.setRenderTarget(i),this.clear&&t.clear(),t.render(this.scene,this.camera),t.setRenderTarget(e),this.clear&&t.clear(),t.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(s.EQUAL,1,4294967295),r.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),r.buffers.stencil.setLocked(!0)}}class ov extends Ps{constructor(){super(),this.needsSwap=!1}render(t){t.state.buffers.stencil.setLocked(!1),t.state.buffers.stencil.setTest(!1)}}class lv{constructor(t,e){if(this.renderer=t,this._pixelRatio=t.getPixelRatio(),e===void 0){const i=t.getSize(new Dt);this._width=i.width,this._height=i.height,e=new pn(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:an}),e.texture.name="EffectComposer.rt1"}else this._width=e.width,this._height=e.height;this.renderTarget1=e,this.renderTarget2=e.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new av(ma),this.copyPass.material.blending=Wi,this.timer=new op}swapBuffers(){const t=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=t}addPass(t){this.passes.push(t),t.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(t,e){this.passes.splice(e,0,t),t.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(t){const e=this.passes.indexOf(t);e!==-1&&this.passes.splice(e,1)}isLastEnabledPass(t){for(let e=t+1;e<this.passes.length;e++)if(this.passes[e].enabled)return!1;return!0}render(t){this.timer.update(),t===void 0&&(t=this.timer.getDelta());const e=this.renderer.getRenderTarget();let i=!1;for(let s=0,r=this.passes.length;s<r;s++){const a=this.passes[s];if(a.enabled!==!1){if(a.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),a.render(this.renderer,this.writeBuffer,this.readBuffer,t,i),a.needsSwap){if(i){const o=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(o.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,t),l.setFunc(o.EQUAL,1,4294967295)}this.swapBuffers()}uh!==void 0&&(a instanceof uh?i=!0:a instanceof ov&&(i=!1))}}this.renderer.setRenderTarget(e)}reset(t){if(t===void 0){const e=this.renderer.getSize(new Dt);this._pixelRatio=this.renderer.getPixelRatio(),this._width=e.width,this._height=e.height,t=this.renderTarget1.clone(),t.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=t,this.renderTarget2=t.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(t,e){this._width=t,this._height=e;const i=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(i,s),this.renderTarget2.setSize(i,s);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(i,s)}setPixelRatio(t){this._pixelRatio=t,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class cv extends Ps{constructor(t,e,i=null,s=null,r=null){super(),this.scene=t,this.camera=e,this.overrideMaterial=i,this.clearColor=s,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new Lt}render(t,e,i){const s=t.autoClear;t.autoClear=!1;let r,a;this.overrideMaterial!==null&&(a=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(t.getClearColor(this._oldClearColor),t.setClearColor(this.clearColor,t.getClearAlpha())),this.clearAlpha!==null&&(r=t.getClearAlpha(),t.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&t.clearDepth(),t.setRenderTarget(this.renderToScreen?null:i),this.clear===!0&&t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil),t.render(this.scene,this.camera),this.clearColor!==null&&t.setClearColor(this._oldClearColor),this.clearAlpha!==null&&t.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=a),t.autoClear=s}}const hv={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new Lt(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class ws extends Ps{constructor(t,e=1,i,s){super(),this.strength=e,this.radius=i,this.threshold=s,this.resolution=t!==void 0?new Dt(t.x,t.y):new Dt(256,256),this.clearColor=new Lt(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),a=Math.round(this.resolution.y/2);this.renderTargetBright=new pn(r,a,{type:an,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){const f=new pn(r,a,{type:an,depthBuffer:!1});f.texture.name="UnrealBloomPass.h"+h,f.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(f);const u=new pn(r,a,{type:an,depthBuffer:!1});u.texture.name="UnrealBloomPass.v"+h,u.texture.generateMipmaps=!1,this.renderTargetsVertical.push(u),r=Math.round(r/2),a=Math.round(a/2)}const o=hv;this.highPassUniforms=gr.clone(o.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new nn({uniforms:this.highPassUniforms,vertexShader:o.vertexShader,fragmentShader:o.fragmentShader}),this.separableBlurMaterials=[];const l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),a=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new Dt(1/r,1/a),r=Math.round(r/2),a=Math.round(a/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=e,this.compositeMaterial.uniforms.bloomRadius.value=.1;const c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new H(1,1,1),new H(1,1,1),new H(1,1,1),new H(1,1,1),new H(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=gr.clone(ma.uniforms),this.blendMaterial=new nn({uniforms:this.copyUniforms,vertexShader:ma.vertexShader,fragmentShader:ma.fragmentShader,premultipliedAlpha:!0,blending:Oo,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new Lt,this._oldClearAlpha=1,this._basic=new Yu,this._fsQuad=new Ql(null)}dispose(){for(let t=0;t<this.renderTargetsHorizontal.length;t++)this.renderTargetsHorizontal[t].dispose();for(let t=0;t<this.renderTargetsVertical.length;t++)this.renderTargetsVertical[t].dispose();this.renderTargetBright.dispose();for(let t=0;t<this.separableBlurMaterials.length;t++)this.separableBlurMaterials[t].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(t,e){let i=Math.round(t/2),s=Math.round(e/2);this.renderTargetBright.setSize(i,s);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(i,s),this.renderTargetsVertical[r].setSize(i,s),this.separableBlurMaterials[r].uniforms.invSize.value=new Dt(1/i,1/s),i=Math.round(i/2),s=Math.round(s/2)}render(t,e,i,s,r){t.getClearColor(this._oldClearColor),this._oldClearAlpha=t.getClearAlpha();const a=t.autoClear;t.autoClear=!1,t.setClearColor(this.clearColor,0),r&&t.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=i.texture,t.setRenderTarget(null),t.clear(),this._fsQuad.render(t)),this.highPassUniforms.tDiffuse.value=i.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,t.setRenderTarget(this.renderTargetBright),t.clear(),this._fsQuad.render(t);let o=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=o.texture,this.separableBlurMaterials[l].uniforms.direction.value=ws.BlurDirectionX,t.setRenderTarget(this.renderTargetsHorizontal[l]),t.clear(),this._fsQuad.render(t),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=ws.BlurDirectionY,t.setRenderTarget(this.renderTargetsVertical[l]),t.clear(),this._fsQuad.render(t),o=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,t.setRenderTarget(this.renderTargetsHorizontal[0]),t.clear(),this._fsQuad.render(t),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&t.state.buffers.stencil.setTest(!0),this.renderToScreen?(t.setRenderTarget(null),this._fsQuad.render(t)):(t.setRenderTarget(i),this._fsQuad.render(t)),t.setClearColor(this._oldClearColor,this._oldClearAlpha),t.autoClear=a}_getSeparableBlurMaterial(t){const e=[],i=t/3;for(let a=0;a<t;a++)e.push(.39894*Math.exp(-.5*a*a/(i*i))/i);const s=[],r=[];for(let a=1;a<t;a+=2){const o=e[a],l=a+1<t?e[a+1]:0,c=o+l;s.push((a*o+(a+1)*l)/c),r.push(c)}return new nn({defines:{KERNEL_PAIRS:s.length},uniforms:{colorTexture:{value:null},invSize:{value:new Dt(.5,.5)},direction:{value:new Dt(.5,.5)},centerWeight:{value:e[0]},gaussianOffsets:{value:s},gaussianWeights:{value:r}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(t){return new nn({defines:{NUM_MIPS:t},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}}ws.BlurDirectionX=new Dt(1,0);ws.BlurDirectionY=new Dt(0,1);const Kr={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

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

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class uv extends Ps{constructor(){super(),this.isOutputPass=!0,this.uniforms=gr.clone(Kr.uniforms),this.material=new ju({name:Kr.name,uniforms:this.uniforms,vertexShader:Kr.vertexShader,fragmentShader:Kr.fragmentShader}),this._fsQuad=new Ql(this.material),this._outputColorSpace=null,this._toneMapping=null}render(t,e,i){this.uniforms.tDiffuse.value=i.texture,this.uniforms.toneMappingExposure.value=t.toneMappingExposure,(this._outputColorSpace!==t.outputColorSpace||this._toneMapping!==t.toneMapping)&&(this._outputColorSpace=t.outputColorSpace,this._toneMapping=t.toneMapping,this.material.defines={},Yt.getTransfer(this._outputColorSpace)===jt&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Il?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Dl?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Nl?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Pa?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Fl?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Ol?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Ul&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(t.setRenderTarget(null),this._fsQuad.render(t)):(t.setRenderTarget(e),this.clear&&t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil),this._fsQuad.render(t))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}const ei=1/120,fh=8,fv=.25,en=.34,Bn=1.8,ba=.95,hr=1.62,dv=.76,pv=9,jl=.42,Rs=6,Xi=10.5,mv=.62,pf=60,dh=42,gv=26,_v=.12,vv=26,xv=24,ph=2.2,Mv=.12,Ua=9.2,Sv=.45,Ev=.12,mf=.15,mh=.08,yv=5,Tv=1.18,bv=10,Av=14,wv=7,Rv=4.2,ga=1.35,Cv=.22,Pv=.25,Lv=5.5,Al=.55,Iv=.72,Dv=.14,Nv=.85,gh=2.4,_h=3.2,Uv=11,vr=1.5,Fv=.245,vh=.8,xh=7,Ov=8.6,Bv=.9,kv=.14,zv=.45,Hv=1.4,Gv=1.15,Vv=3,Gi=.34,Wv=.96,Mh=.55,Xv=.35,qv=2.2,Yv=.95,Vi=.4,Kv=4.5,Zv=2.5,Vs=82,$v=10,Jv=5,Qv=6,Si=Math.PI/2-.02,gf=.0022,jv=.036,tx=.024,ex=.038,nx=.3,ix=.018,Sh=11,sx=-22,rx=24,ax=4946094,ox=.0019,lx=1797830,cx=7649023,Ss=[-.48,.62,.5],Eh="rooftop-flow-best-time",_f="rooftop-flow-settings",_o=Math.PI*2;function Zt(n,t,e){return n<t?t:n>e?e:n}function wt(n,t,e){return n+(t-n)*e}function vi(n,t,e,i){return e<=0||i<=0?n:t+(n-t)*Math.exp(-e*i)}function bn(n,t,e){const i=t-n;if(i===0)return e<n?0:1;const s=Zt((e-n)/i,0,1);return s*s*(3-2*s)}function Fa(n,t){let e=(t-n)%_o;return e>Math.PI?e-=_o:e<-Math.PI&&(e+=_o),e}function ze(n,t){return Math.sqrt(n*n+t*t)}function Ls(n){let t=n>>>0;return function(){t=t+1831565813>>>0;let i=t;return i=Math.imul(i^i>>>15,i|1),i^=i+Math.imul(i^i>>>7,i|61),((i^i>>>14)>>>0)/4294967296}}const yh=new Set(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Tab"]);function Th(n){if(n===null||!(n instanceof HTMLElement))return!1;const t=n.tagName;return t==="INPUT"||t==="TEXTAREA"||t==="SELECT"?!0:n.isContentEditable}function hx(n){n.forward=!1,n.back=!1,n.left=!1,n.right=!1,n.jump=!1,n.jumpPressed=!1,n.sprint=!1,n.slide=!1,n.slidePressed=!1,n.interact=!1,n.interactPressed=!1,n.lookX=0,n.lookY=0}function ux(n,t){t.forward=n.forward===!0,t.back=n.back===!0,t.left=n.left===!0,t.right=n.right===!0,t.jump=n.jump===!0,t.jumpPressed=n.jumpPressed===!0,t.sprint=n.sprint===!0,t.slide=n.slide===!0,t.slidePressed=n.slidePressed===!0,t.interact=n.interact===!0,t.interactPressed=n.interactPressed===!0,t.lookX=Number.isFinite(n.lookX)?n.lookX:0,t.lookY=Number.isFinite(n.lookY)?n.lookY:0}class fx{onLockChange=null;onLockFailed=null;onPauseKey=null;onRestartKey=null;target;held=new Set;enabled=!0;overrideProvider=null;jumpLatch=!1;slideLatch=!1;interactLatch=!1;lookAccumX=0;lookAccumY=0;lockedFlag=!1;disposed=!1;handleKeyDown=t=>{const e=t.code;if(e==="Escape"){this.onPauseKey!==null&&this.onPauseKey();return}if(!this.enabled)return;yh.has(e)&&!Th(t.target)&&t.preventDefault();const i=this.held.has(e);this.held.add(e),!(t.repeat||i)&&(e==="Space"?this.jumpLatch=!0:e==="ControlLeft"||e==="ControlRight"||e==="KeyC"?this.slideLatch=!0:e==="KeyE"?this.interactLatch=!0:e==="KeyR"&&this.onRestartKey!==null&&this.onRestartKey())};handleKeyUp=t=>{this.enabled&&yh.has(t.code)&&!Th(t.target)&&t.preventDefault(),this.held.delete(t.code)};handleMouseMove=t=>{if(!this.enabled||!this.isLocked())return;const e=t.movementX,i=t.movementY;Number.isFinite(e)&&(this.lookAccumX+=e),Number.isFinite(i)&&(this.lookAccumY+=i)};handlePointerLockChange=()=>{this.syncLock()};handlePointerLockError=()=>{this.releaseAll(),this.syncLock(),this.onLockFailed!==null&&this.onLockFailed()};handleBlur=()=>{this.releaseAll()};handleVisibilityChange=()=>{document.visibilityState==="hidden"&&this.releaseAll()};handleContextMenu=t=>{t.preventDefault()};constructor(t){this.target=t,this.lockedFlag=document.pointerLockElement===t,window.addEventListener("keydown",this.handleKeyDown),window.addEventListener("keyup",this.handleKeyUp),window.addEventListener("blur",this.handleBlur),document.addEventListener("visibilitychange",this.handleVisibilityChange),document.addEventListener("pointerlockchange",this.handlePointerLockChange),document.addEventListener("pointerlockerror",this.handlePointerLockError),document.addEventListener("mousemove",this.handleMouseMove,{passive:!0}),t.addEventListener("contextmenu",this.handleContextMenu)}consume(t){const e=this.overrideProvider;if(e!==null)return ux(e(),t),this.clearEdges(),t;if(!this.enabled)return hx(t),t;const i=this.held;return t.forward=i.has("KeyW")||i.has("ArrowUp"),t.back=i.has("KeyS")||i.has("ArrowDown"),t.left=i.has("KeyA")||i.has("ArrowLeft"),t.right=i.has("KeyD")||i.has("ArrowRight"),t.jump=i.has("Space"),t.sprint=i.has("ShiftLeft")||i.has("ShiftRight"),t.slide=i.has("ControlLeft")||i.has("ControlRight")||i.has("KeyC"),t.interact=i.has("KeyE"),t.jumpPressed=this.jumpLatch,t.slidePressed=this.slideLatch,t.interactPressed=this.interactLatch,t.lookX=this.lookAccumX,t.lookY=this.lookAccumY,this.clearEdges(),t}setEnabled(t){this.enabled!==t&&(this.enabled=t,this.releaseAll())}setOverride(t){this.overrideProvider=t,this.clearEdges()}requestLock(){if(!(this.disposed||this.isLocked()))try{const t=this.target.requestPointerLock();t!==void 0&&typeof t.catch=="function"&&t.catch(()=>{!this.disposed&&this.onLockFailed!==null&&this.onLockFailed()})}catch{this.onLockFailed!==null&&this.onLockFailed()}}exitLock(){try{this.isLocked()&&document.exitPointerLock()}catch{}}get locked(){return this.isLocked()}dispose(){this.disposed||(this.disposed=!0,window.removeEventListener("keydown",this.handleKeyDown),window.removeEventListener("keyup",this.handleKeyUp),window.removeEventListener("blur",this.handleBlur),document.removeEventListener("visibilitychange",this.handleVisibilityChange),document.removeEventListener("pointerlockchange",this.handlePointerLockChange),document.removeEventListener("pointerlockerror",this.handlePointerLockError),document.removeEventListener("mousemove",this.handleMouseMove),this.target.removeEventListener("contextmenu",this.handleContextMenu),this.releaseAll(),this.overrideProvider=null,this.onLockChange=null,this.onLockFailed=null,this.onPauseKey=null,this.onRestartKey=null)}isLocked(){return document.pointerLockElement===this.target}syncLock(){const t=this.isLocked();t!==this.lockedFlag&&(this.lockedFlag=t,t||this.releaseAll(),this.onLockChange!==null&&this.onLockChange(t))}clearEdges(){this.jumpLatch=!1,this.slideLatch=!1,this.interactLatch=!1,this.lookAccumX=0,this.lookAccumY=0}releaseAll(){this.held.clear(),this.clearEdges()}}function bh(){return{forward:!1,back:!1,left:!1,right:!1,jump:!1,jumpPressed:!1,sprint:!1,slide:!1,slidePressed:!1,interact:!1,interactPressed:!1,lookX:0,lookY:0}}const dx=6,px=1<<18,mx=.5,vo=16,Ah=4,Zr=1e-4,wh=.001,gx=.05,$r=.1,_x=.5,vx=.18,xx=.25;function xo(){return{idx:new Int32Array(128),n:0}}function Mx(n,t){if(n.n===n.idx.length){const e=new Int32Array(n.idx.length*2);e.set(n.idx),n.idx=e}n.idx[n.n++]=t}class Sx{boxes;_aabb;_cell;_originCX;_originCZ;_cols;_rows;_start;_items;_mark;_marker;_bufMove;_bufProbe;_bufCheck;_pnx;_pnz;_pdepth;_tEnter;_tExit;_sampleTop;constructor(t){const e=[];for(let v=0;v<t.length;v++){const E=t[v];if(E.solid===!1)continue;const T=E.rotY??0;e.push({cx:E.pos[0],cy:E.pos[1],cz:E.pos[2],hx:Math.abs(E.size[0])*.5,hy:Math.abs(E.size[1])*.5,hz:Math.abs(E.size[2])*.5,rotY:T,cos:Math.cos(T),sin:Math.sin(T),wallrun:E.wallrun===!0,vault:E.vault===!0,id:e.length,tag:E.tag??""})}this.boxes=e;const i=e.length,s=new Float64Array(i*6);let r=1/0,a=-1/0,o=1/0,l=-1/0;for(let v=0;v<i;v++){const E=e[v],T=Math.abs(E.cos)*E.hx+Math.abs(E.sin)*E.hz,w=Math.abs(E.sin)*E.hx+Math.abs(E.cos)*E.hz,b=v*6;s[b]=E.cx-T,s[b+1]=E.cx+T,s[b+2]=E.cy-E.hy,s[b+3]=E.cy+E.hy,s[b+4]=E.cz-w,s[b+5]=E.cz+w,s[b]<r&&(r=s[b]),s[b+1]>a&&(a=s[b+1]),s[b+4]<o&&(o=s[b+4]),s[b+5]>l&&(l=s[b+5])}this._aabb=s;let c=dx,h=0,f=0,u=1,d=1;if(i>0)for(;h=Math.floor(r/c),f=Math.floor(o/c),u=Math.floor(a/c)-h+1,d=Math.floor(l/c)-f+1,!(u*d<=px);)c*=2;this._cell=c,this._originCX=h,this._originCZ=f,this._cols=u,this._rows=d;const _=u*d,M=new Int32Array(_+1);for(let v=0;v<i;v++){const E=v*6,T=Math.floor(s[E]/c)-h,w=Math.floor(s[E+1]/c)-h,b=Math.floor(s[E+4]/c)-f,g=Math.floor(s[E+5]/c)-f;for(let y=b;y<=g;y++){const I=y*u;for(let A=T;A<=w;A++)M[I+A+1]++}}for(let v=0;v<_;v++)M[v+1]+=M[v];const m=new Int32Array(M[_]),p=new Int32Array(_);for(let v=0;v<i;v++){const E=v*6,T=Math.floor(s[E]/c)-h,w=Math.floor(s[E+1]/c)-h,b=Math.floor(s[E+4]/c)-f,g=Math.floor(s[E+5]/c)-f;for(let y=b;y<=g;y++){const I=y*u;for(let A=T;A<=w;A++){const C=I+A;m[M[C]+p[C]]=v,p[C]++}}}this._start=M,this._items=m,this._mark=new Int32Array(i),this._marker=0,this._bufMove=xo(),this._bufProbe=xo(),this._bufCheck=xo(),this._pnx=0,this._pnz=0,this._pdepth=0,this._tEnter=0,this._tExit=0,this._sampleTop=0}get size(){return this.boxes.length}move(t,e,i,s,r,a,o,l,c,h,f){let u=t,d=e,_=i;f.grounded=!1,f.ceiling=!1,f.wall=!1,f.groundId=-1;const M=this.boxes;if(M.length===0)return f.x=u+s,f.y=d+r,f.z=_+a,f;const m=Math.sqrt(s*s+r*r+a*a),p=o*mx;let v=p>1e-6?Math.ceil(m/p):vo;v>=1||(v=1),v>vo&&(v=vo);const E=s/v,T=r/v,w=a/v,b=this._bodyRadius(o),g=this._bufMove;for(let y=0;y<v;y++){u+=E,_+=w;for(let A=0;A<Ah;A++){this._gather(u-o,u+o,d,d+l,_-o,_+o,g);let C=!1;for(let N=0;N<g.n;N++){const U=M[g.idx[N]];if(!this._spanOverlap(U,d,l))continue;const P=u-U.cx,B=_-U.cz,V=U.cos*P-U.sin*B,O=U.sin*P+U.cos*B;if(!this._penetrateLocal(U,V,O,o))continue;const tt=U.cy+U.hy,X=tt-d;if(c>0&&h&&X>0&&X<=c+1e-6&&!this.overlaps(u,tt,_,o,l)){d=tt,C=!0;continue}const j=this._pdepth,et=U.cos*this._pnx+U.sin*this._pnz,yt=-U.sin*this._pnx+U.cos*this._pnz;u+=et*j,_+=yt*j,f.wall=!0,j>1e-9&&(C=!0)}if(!C)break}const I=d;if(d+=T,T<0){this._gather(u-o,u+o,d,I,_-o,_+o,g);let A=-1/0,C=-1;for(let N=0;N<g.n;N++){const U=M[g.idx[N]],P=U.cy+U.hy;P<=d||P>I+Zr||P<=A||this._footprintOverlap(U,u,_,b)&&(A=P,C=U.id)}C>=0&&(d=A,f.grounded=!0,f.groundId=C)}else if(T>0){this._gather(u-o,u+o,I+l,d+l,_-o,_+o,g);let A=1/0,C=!1;for(let N=0;N<g.n;N++){const U=M[g.idx[N]],P=U.cy-U.hy;P>=d+l||P<I+l-Zr||P>=A||this._footprintOverlap(U,u,_,b)&&(A=P,C=!0)}C&&(d=A-l,f.ceiling=!0)}for(let A=0;A<Ah;A++){this._gather(u-o,u+o,d,d+l,_-o,_+o,g);let C=!1;for(let N=0;N<g.n;N++){const U=M[g.idx[N]];if(!this._spanOverlap(U,d,l)||!this._footprintOverlap(U,u,_,b))continue;const P=U.cy+U.hy,B=U.cy-U.hy,V=P-d,O=d+l-B;V<=O?(d=P,T<=0&&(f.grounded=!0,f.groundId=U.id)):(d=B-l,T>0&&(f.ceiling=!0)),C=!0}if(!C)break}}return f.x=u,f.y=d,f.z=_,f}overlaps(t,e,i,s,r){const a=this._bodyRadius(s),o=this._bufCheck;this._gather(t-s,t+s,e,e+r,i-s,i+s,o);for(let l=0;l<o.n;l++){const c=this.boxes[o.idx[l]];if(this._spanOverlap(c,e,r)&&this._footprintOverlap(c,t,i,a))return!0}return!1}groundBelow(t,e,i,s,r){const a=e-r,o=e+gx,l=this._bodyRadius(s),c=this._bufCheck;this._gather(t-s,t+s,a,o,i-s,i+s,c);let h=-1/0,f=-1;for(let u=0;u<c.n;u++){const d=this.boxes[c.idx[u]],_=d.cy+d.hy;_<a||_>o||_<=h||this._footprintOverlap(d,t,i,l)&&(h=_,f=d.id)}return{y:h,id:f}}ceilingAbove(t,e,i,s,r){const a=e+r,o=this._bodyRadius(s),l=this._bufCheck;this._gather(t-s,t+s,e,a,i-s,i+s,l);let c=1/0;for(let h=0;h<l.n;h++){const f=this.boxes[l.idx[h]],u=f.cy-f.hy;u<=e||u>a||u>=c||this._footprintOverlap(f,t,i,o)&&(c=u)}return c}probeWall(t,e,i,s,r,a,o,l,c){const h=Math.sqrt(a*a+o*o);if(h<1e-6)return null;const f=a/h,u=o/h,d=s+l,_=this._bufCheck;this._gather(t-d,t+d,e-$r,e+$r,i-d,i+d,_);let M=1/0,m=!1;for(let p=0;p<_.n;p++){const v=this.boxes[_.idx[p]];if(!v.wallrun)continue;const E=v.cy+v.hy,T=v.cy-v.hy;if(e<T-$r||e>E+$r||E<e+r*_x)continue;const w=v.cos*f-v.sin*u,b=v.sin*f+v.cos*u,g=t-v.cx,y=i-v.cz,I=v.cos*g-v.sin*y,A=v.sin*g+v.cos*y;let C=0,N=0,U=0,P=0,B=0;if(Math.abs(w)>=Math.abs(b)?(C=w>=0?-1:1,U=C*I-v.hx,P=A,B=v.hz):(N=b>=0?-1:1,U=N*A-v.hz,P=I,B=v.hx),U>l+s||U<-s||Math.abs(P)>B+s)continue;const V=U-s>0?U-s:0;V>=M||(M=V,c.nx=v.cos*C+v.sin*N,c.nz=-v.sin*C+v.cos*N,c.distance=V,c.id=v.id,m=!0)}return m?c:null}probeLedge(t,e,i,s,r,a,o,l,c,h,f){const u=Math.sqrt(r*r+a*a);if(u<1e-6)return null;const d=r/u,_=a/u,M=o+s;if(M<=0)return null;const m=e+l,p=e+c;if(p<m)return null;const v=Math.max(1,Math.ceil(M/vx)),E=M/v,T=E*.5+1e-6;let w=-1,b=0,g=1;for(;g<=v;g++){const U=E*g,P=this._sampleBand(t+d*U,i+_*U,T,m,p);if(P>=0){w=P,b=this._sampleTop;break}if(P===-2)return null}if(w<0)return null;const y=this.boxes[w],I=E*g;let A=I-T>0?I-T:0,C=I+T;for(this._slabLocal(y,t,i,d,_)&&(A=this._tEnter>0?this._tEnter:0,C=this._tExit),C>M&&(C=M),g=g+1;g<=v;g++){const U=E*g;if(U<=C)continue;const P=this._sampleBand(t+d*U,i+_*U,T,m,p);if(P<0||Math.abs(this._sampleTop-b)>xx)break;let B=U+T;this._slabLocal(this.boxes[P],t,i,d,_)&&(B=this._tExit),B>C&&(C=B>M?M:B)}let N=A+s;return N>C&&(N=C),h>0&&this.overlaps(t+d*N,b,i+_*N,s,h)?null:(f.topY=b,f.nearDist=A,f.farDist=C,f.vault=y.vault,f.id=y.id,f)}_gather(t,e,i,s,r,a,o){o.n=0;const l=this._items;if(l.length===0)return;const c=this._cell,h=this._cols;let f=Math.floor(t/c)-this._originCX,u=Math.floor(e/c)-this._originCX,d=Math.floor(r/c)-this._originCZ,_=Math.floor(a/c)-this._originCZ;if(f<0&&(f=0),d<0&&(d=0),u>h-1&&(u=h-1),_>this._rows-1&&(_=this._rows-1),f>u||d>_)return;this._marker>=2147483646&&(this._mark.fill(0),this._marker=0);const M=++this._marker,m=this._mark,p=this._start,v=this._aabb;for(let E=d;E<=_;E++){const T=E*h;for(let w=f;w<=u;w++){const b=T+w,g=p[b+1];for(let y=p[b];y<g;y++){const I=l[y];if(m[I]===M)continue;m[I]=M;const A=I*6;v[A]>e||v[A+1]<t||v[A+2]>s||v[A+3]<i||v[A+4]>a||v[A+5]<r||Mx(o,I)}}}}_bodyRadius(t){return t>wh?t-wh:t}_spanOverlap(t,e,i){return e+Zr<t.cy+t.hy&&e+i-Zr>t.cy-t.hy}_footprintOverlap(t,e,i,s){const r=e-t.cx,a=i-t.cz,o=t.cos*r-t.sin*a,l=t.sin*r+t.cos*a,c=o<-t.hx?-t.hx:o>t.hx?t.hx:o,h=l<-t.hz?-t.hz:l>t.hz?t.hz:l,f=o-c,u=l-h;return f*f+u*u<s*s}_penetrateLocal(t,e,i,s){const r=e<-t.hx?-t.hx:e>t.hx?t.hx:e,a=i<-t.hz?-t.hz:i>t.hz?t.hz:i,o=e-r,l=i-a,c=o*o+l*l;if(c>1e-18){if(c>=s*s)return!1;const m=Math.sqrt(c),p=1/m;return this._pnx=o*p,this._pnz=l*p,this._pdepth=s-m,!0}let h=t.hx-e,f=1,u=0;const d=e+t.hx;d<h&&(h=d,f=-1,u=0);const _=t.hz-i;_<h&&(h=_,f=0,u=1);const M=i+t.hz;return M<h&&(h=M,f=0,u=-1),this._pnx=f,this._pnz=u,this._pdepth=h+s,!0}_slabLocal(t,e,i,s,r){const a=e-t.cx,o=i-t.cz,l=t.cos*a-t.sin*o,c=t.sin*a+t.cos*o,h=t.cos*s-t.sin*r,f=t.sin*s+t.cos*r;let u=-1/0,d=1/0;if(Math.abs(h)>1e-9){const _=1/h;let M=(-t.hx-l)*_,m=(t.hx-l)*_;if(M>m){const p=M;M=m,m=p}M>u&&(u=M),m<d&&(d=m)}else if(l<-t.hx||l>t.hx)return!1;if(Math.abs(f)>1e-9){const _=1/f;let M=(-t.hz-c)*_,m=(t.hz-c)*_;if(M>m){const p=M;M=m,m=p}M>u&&(u=M),m<d&&(d=m)}else if(c<-t.hz||c>t.hz)return!1;return d<=u||d<=0?!1:(this._tEnter=u,this._tExit=d,!0)}_sampleBand(t,e,i,s,r){const a=this._bufProbe;this._gather(t-i,t+i,s,r,e-i,e+i,a);let o=-1,l=-1/0,c=!1;for(let h=0;h<a.n;h++){const f=a.idx[h],u=this.boxes[f];if(!this._footprintOverlap(u,t,e,i))continue;const d=u.cy+u.hy;if(d>r){u.cy-u.hy<r&&(c=!0);continue}d<s||d>l&&(l=d,o=f)}return this._sampleTop=l,o>=0?o:c?-2:-1}}const Mo=.6,Ex=1,Ws=.35,Rh=.2,yx=-400,Xs=.08,Jr=.3,Tx=["north","south","east","west"];function ce(n,t,e,i,s,r,a,o){return{pos:[n,t,e],size:[i,s,r],mat:a,tag:o}}function xe(n,t,e,i,s,r,a,o){return{pos:[n,t,e],size:[i,s,r],mat:a,tag:o,solid:!1,castShadow:!1}}function Ki(n,t,e,i){return n*e+t*i}function Zi(n,t,e,i){return-n*i+t*e}function tc(n){const{x:t,z:e,w:i,d:s,top:r}=n,a=n.parapet===void 0?Ex:n.parapet,o=n.parapetSides===void 0?Tx:n.parapetSides,l=n.facade===void 0?"wall":n.facade,c=n.tag===void 0?"roof":n.tag,h=[];if(h.push(ce(t,r-Mo*.5,e,i,Mo,s,"roof",c)),!n.noTower){const f=r-Mo,u=f-yx;h.push(ce(t,f-u*.5,e,i-Rh*2,u,s-Rh*2,l,"tower")),h.push(xe(t,f-.18,e,i-.05,.36,s-.05,"concrete","soffit"))}if(a>0){const f=r+a*.5,u=Ws*.5;for(let d=0;d<o.length;d++){const _=o[d];_==="north"?h.push(ce(t,f,e-s*.5+u,i,a,Ws,"roofEdge","parapet")):_==="south"?h.push(ce(t,f,e+s*.5-u,i,a,Ws,"roofEdge","parapet")):_==="west"?h.push(ce(t-i*.5+u,f,e,Ws,a,s,"roofEdge","parapet")):h.push(ce(t+i*.5-u,f,e,Ws,a,s,"roofEdge","parapet"))}}return h}function Fn(n,t,e,i){const r=Xs*.5;return i==="north"?[ce(n,r,t+Jr,e,Xs,.34,"red","kerb")]:i==="south"?[ce(n,r,t-Jr,e,Xs,.34,"red","kerb")]:i==="west"?[ce(n+Jr,r,t,.34,Xs,e,"red","kerb")]:[ce(n-Jr,r,t,.34,Xs,e,"red","kerb")]}function Pe(n,t,e,i){const s=[];s.push(ce(n,e+.06,t,2.1,.12,2.1,"red","lattice-base")),s.push(xe(n,e+.17,t,1.7,.1,1.7,"redDark","lattice-base"));for(let c=0;c<4;c++){const h=c===0||c===3?1:-1,f=c<2?1:-1;s.push(ce(n+h*.62,e+.12+i*.5,t+f*.62,.11,i,.11,"red","lattice"))}const o=Math.max(2,Math.floor(i/1.9));for(let c=1;c<=o;c++){const h=e+.12+i*c/(o+1);s.push(xe(n,h,t-.62,.62*2+.11,.08,.08,"red","lattice")),s.push(xe(n,h,t+.62,.62*2+.11,.08,.08,"red","lattice"))}const l=e+.12+i;return s.push(ce(n,l+.9,t,.14,1.8,.14,"metal","mast")),s.push(xe(n,l+1.5,t,1.3,.07,.07,"metal","mast")),s.push(xe(n,l+1.2,t,.9,.07,.07,"metal","mast")),s}function Ei(n,t,e,i){const s=i===void 0?0:i,r=Math.cos(s),a=Math.sin(s),o=1.7,l=.85,c=1.1,h=[];h.push({pos:[n,e+.06,t],size:[o+.16,.12,l+.16],mat:"redDark",rotY:s,solid:!1,castShadow:!1,tag:"cabinet-base"}),h.push({pos:[n,e+c*.5,t],size:[o,c,l],mat:"red",rotY:s,vault:!0,tag:"cabinet"}),h.push({pos:[n,e+c+.04,t],size:[o+.12,.08,l+.12],mat:"redDark",rotY:s,solid:!1,castShadow:!1,tag:"cabinet-lid"});for(let f=0;f<5;f++){const u=e+.22+f*.16;h.push({pos:[n+Ki(0,l*.5+.03,r,a),u,t+Zi(0,l*.5+.03,r,a)],size:[o-.3,.08,.06],mat:"darkMetal",rotY:s,solid:!1,castShadow:!1,tag:"louvre"})}return h}function ii(n,t,e,i,s,r,a){const o=Math.cos(a),l=Math.sin(a),c=Math.max(2,Math.ceil(r/.3)),h=s/c,f=[];for(let u=0;u<c;u++){const d=r*(u+1)/c,_=(u+.5)*h;f.push({pos:[n+Ki(_,0,o,l),e+d*.5,t+Zi(_,0,o,l)],size:[h,d,i],mat:"red",rotY:a,tag:"ramp"})}for(let u=-1;u<=1;u+=2){const d=u*(i*.5+.04);f.push({pos:[n+Ki(s*.5,d,o,l),e+r*.5,t+Zi(s*.5,d,o,l)],size:[s,r,.08],mat:"redDark",rotY:a,solid:!1,castShadow:!1,tag:"ramp-cheek"})}return f}function kn(n,t,e,i,s,r,a){const o=a===void 0?0:a,l=Math.cos(o),c=Math.sin(o),h=r>=.45&&r<=1.4,f=[];for(let u=-1;u<=1;u+=2){const d=u*(i*.5-.22);f.push({pos:[n+Ki(d,0,l,c),e+.06,t+Zi(d,0,l,c)],size:[.3,.12,s],mat:"darkMetal",rotY:o,tag:"ac-foot"})}f.push({pos:[n,e+.12+r*.5,t],size:[i,r,s],mat:"metal",rotY:o,vault:h,tag:"ac"}),f.push({pos:[n,e+.12+r+.05,t],size:[i+.14,.1,s+.14],mat:"metal",rotY:o,tag:"ac-lid"}),f.push({pos:[n,e+.12+r+.12,t],size:[Math.min(i,s)*.6,.06,Math.min(i,s)*.6],mat:"darkMetal",rotY:o,solid:!1,castShadow:!1,tag:"ac-grille"});for(let u=0;u<3;u++){const d=e+.3+u*(r/4);if(d>e+.12+r-.1)break;f.push({pos:[n+Ki(0,-(s*.5+.03),l,c),d,t+Zi(0,-(s*.5+.03),l,c)],size:[i-.26,.07,.06],mat:"darkMetal",rotY:o,solid:!1,castShadow:!1,tag:"ac-louvre"})}return f}function Oa(n,t,e,i,s,r,a){const o=a?"red":"metal",l=a?"duct-red":"duct",c=.9,h=r==="x",f=[],u=e+s*.5;f.push({pos:[n,u,t],size:h?[i,s,c]:[c,s,i],mat:o,vault:s>=.45&&s<=1.4,tag:l});for(let _=-1;_<=1;_+=2){const M=h?n+_*(i*.5-.3):n,m=h?t:t+_*(i*.5-.3);f.push({pos:[M,u,m],size:h?[.14,s+.14,c+.14]:[c+.14,s+.14,.14],mat:o,solid:!1,castShadow:!1,tag:l+"-flange"}),f.push(ce(M,e-.6,m,.16,1.2,.16,"darkMetal","duct-leg"))}const d=Math.max(1,Math.floor(i/2.4));for(let _=1;_<d;_++){const M=-i*.5+i*_/d;f.push(xe(h?n+M:n,u,h?t:t+M,h?.1:c+.1,s+.1,h?c+.1:.1,a?"redDark":"metal",l+"-rib"))}return f}function Ee(n,t,e,i,s,r,a){const o=[];o.push(ce(n,e+r*.5,t,i,r,s,"wall","housing")),o.push(ce(n,e+r+.09,t,i+.26,.18,s+.26,"roofEdge","housing-cap"));const l=2.05,c=.95,h=e+l*.5;return a==="north"?(o.push(ce(n,h,t-s*.5-.04,c,l,.1,"red","door")),o.push(xe(n,h,t-s*.5-.1,c+.18,l+.16,.06,"roofEdge","door-frame"))):a==="south"?(o.push(ce(n,h,t+s*.5+.04,c,l,.1,"red","door")),o.push(xe(n,h,t+s*.5+.1,c+.18,l+.16,.06,"roofEdge","door-frame"))):a==="west"?(o.push(ce(n-i*.5-.04,h,t,.1,l,c,"red","door")),o.push(xe(n-i*.5-.1,h,t,.06,l+.16,c+.18,"roofEdge","door-frame"))):(o.push(ce(n+i*.5+.04,h,t,.1,l,c,"red","door")),o.push(xe(n+i*.5+.1,h,t,.06,l+.16,c+.18,"roofEdge","door-frame"))),o.push(ce(n+i*.22,e+r+.45,t,.7,.6,.7,"metal","housing-vent")),o}function xr(n,t,e,i,s){const r=[];r.push({pos:[n,e+.015,t],size:[i,.03,s],mat:"rubber",solid:!1,castShadow:!1,tag:"grate"});const a=i>=s,o=a?i:s,l=Math.max(2,Math.floor(o/.62));for(let c=0;c<l;c++){const h=-o*.5+o*(c+.5)/l;r.push(xe(a?n+h:n,e+.035,a?t:t+h,a?.14:i-.1,.03,a?s-.1:.14,"darkMetal","grate-slat"))}return r}function un(n,t,e,i,s,r){const a="metal",l=i==="x",c=[],h=Math.max(2,Math.round(e/1.7));for(let f=0;f<=h;f++){const u=-e*.5+e*f/h;c.push({pos:[l?n+u:n,s+1*.5,l?t:t+u],size:[.08,1,.08],mat:a,tag:"railing-post"})}for(let f=0;f<2;f++){const u=s+(f===0?.55:.98);c.push({pos:[n,u,t],size:l?[e,.07,.07]:[.07,.07,e],mat:a,vault:r,tag:"railing"})}return c}function Ze(n,t,e,i,s,r){const a=r?"red":"metal",o=s==="x",l=[],c=[-.26,0,.26],h=[.16,.2,.13];for(let u=0;u<c.length;u++){const d=h[u];l.push({pos:[o?n:n+c[u],e+d*.5,o?t+c[u]:t],size:o?[i,d,d]:[d,d,i],mat:a,tag:"pipe"})}const f=Math.max(2,Math.round(i/4.5));for(let u=0;u<=f;u++){const d=-i*.5+i*u/f;l.push(xe(o?n+d:n,e+.12,o?t:t+d,o?.1:.8,.24,o?.8:.1,"darkMetal","pipe-saddle"))}return l}function vf(n){const{x:t,z:e,baseY:i,length:s,height:r,axis:a}=n,o=n.thickness===void 0?.5:n.thickness,l=a==="x",c=[],h=i+r*.5;c.push({pos:[t,h,e],size:l?[s,r,o]:[o,r,s],mat:"concrete",wallrun:!0,tag:"wallrun"});const f=[.34,.5,.66];for(let u=0;u<f.length;u++){const d=i+r*f[u];for(let _=-1;_<=1;_+=2)c.push(xe(l?t:t+_*(o*.5+.03),d,l?e+_*(o*.5+.03):e,l?s:.06,u===1?.5:.22,l?.06:s,u===1?"red":"redDark","wallrun-stripe"))}return c.push({pos:[t,i+r+.1,e],size:l?[s,.2,o+.22]:[o+.22,.2,s],mat:"roofEdge",tag:"wallrun-cap"}),c}function Qr(n,t,e,i){return[xe(n,e+.05,t,.34,.1,.34,"darkMetal","flag-base"),xe(n,e+i*.5,t,.07,i,.07,"metal","flag-pole"),xe(n+.48,e+i-.42,t,.9,.55,.03,"redDark","flag")]}function bx(n,t,e,i,s,r,a){const o=e-n,l=i-t,c=Math.sqrt(o*o+l*l),h=Math.atan2(-l,o),f=(n+e)*.5,u=(t+i)*.5,d=Math.cos(h),_=Math.sin(h),M=[];M.push({pos:[f,s-.12,u],size:[c,.24,r],mat:"darkMetal",rotY:h,tag:"bridge"});for(let m=-1;m<=1;m+=2){const p=m*(r*.5-.15);M.push({pos:[f+Ki(0,p,d,_),s-.45,u+Zi(0,p,d,_)],size:[c,.42,.18],mat:"darkMetal",rotY:h,tag:"bridge-beam"})}for(let m=-1;m<=1;m+=2){const p=m*(r*.5-.06);M.push({pos:[f+Ki(0,p,d,_),s+.06,u+Zi(0,p,d,_)],size:[c,.12,.12],mat:"red",rotY:h,tag:"bridge-kerb-red"})}return M}function Ax(n,t,e,i,s){const a=[];return a.push(ce(n,e+.34*.5,t,i,.34,s,"glass","skylight")),a.push(xe(n,e+.34+.03,t,i+.14,.08,.14,"darkMetal","skylight-frame")),a.push(xe(n,e+.34+.03,t,.14,.08,s+.14,"darkMetal","skylight-frame")),a.push(ce(n-i*.5-.06,e+.34*.5,t,.12,.34+.08,s+.12,"darkMetal","skylight-kerb")),a.push(ce(n+i*.5+.06,e+.34*.5,t,.12,.34+.08,s+.12,"darkMetal","skylight-kerb")),a}function ec(n,t,e,i){const s=[];s.push(ce(n,e+.08,t,.8,.16,.8,"darkMetal","mast-base")),s.push(ce(n,e+.16+i*.5,t,.16,i,.16,"metal","mast"));for(let r=1;r<=3;r++){const a=e+.16+i*r/4;s.push(xe(n,a,t,1.6-r*.3,.06,.06,"metal","mast-arm"))}return s.push(xe(n+.45,e+i*.62,t,.12,1,1,"sign","mast-dish")),s.push(xe(n,e+.16+i+.3,t,.07,.6,.07,"metal","mast-tip")),s}function jr(n,t,e,i,s,r,a){const o=a?"redDark":"sign",l=r==="north"||r==="south",c=[];c.push({pos:[n,e,t],size:l?[i,s,.3]:[.3,s,i],mat:o,solid:!1,castShadow:!1,tag:"sign"});for(let h=-1;h<=1;h+=2)c.push(xe(l?n+h*(i*.5-.3):n,e,l?t:t+h*(i*.5-.3),l?.12:.36,s+.2,l?.36:.12,"darkMetal","sign-rail"));return c}function te(n,t,e,i,s){return{x0:n,x1:t,z0:e,z1:i,top:s}}function Aa(n){return(n.x0+n.x1)*.5}function wa(n){return(n.z0+n.z1)*.5}function q(n,t){for(let e=0;e<t.length;e++)n.push(t[e])}function he(n,t,e,i,s){q(n,tc({x:Aa(t),z:wa(t),w:t.x1-t.x0,d:t.z1-t.z0,top:t.top,parapetSides:e,facade:"wall",tag:i}))}function lr(n,t,e){q(n,tc({x:Aa(t),z:wa(t),w:t.x1-t.x0,d:t.z1-t.z0,top:t.top,parapet:0,facade:"concrete",tag:e}))}function Se(n,t,e,i,s){e==="east"?q(n,On(Fn(t.x1,s,i,"east"),t.top)):e==="west"?q(n,On(Fn(t.x0,s,i,"west"),t.top)):e==="north"?q(n,On(Fn(s,t.z0,i,"north"),t.top)):q(n,On(Fn(s,t.z1,i,"south"),t.top))}function On(n,t){for(let e=0;e<n.length;e++)n[e].pos[1]+=t;return n}function ue(n,t,e,i,s,r){const a=Array.isArray(i)?i:[i],o=1.6,l=t.x0+o,c=t.x1-o,h=t.z0+o,f=t.z1-o,u=Math.max(1,Math.floor((c-l)/s)),d=Math.max(1,Math.floor((f-h)/s)),_=(c-l)/u,M=(f-h)/d;for(let m=0;m<u;m++)for(let p=0;p<d;p++){const v=l+_*(m+.5)+(e()-.5)*_*.35,E=h+M*(p+.5)+(e()-.5)*M*.35;let T=!1;for(let g=0;g<a.length;g++){const y=a[g],I=y.axis==="x"?E:v;if(Math.abs(I-y.line)<y.half){T=!0;break}}if(T||e()>r)continue;const w=Math.min(Math.min(v-t.x0,t.x1-v),Math.min(E-t.z0,t.z1-E)),b=e();if(b<.34){const g=1.3+e()*1.5,y=1+e()*1.1,I=w<4?.9+e()*1.3:.75+e()*.5;q(n,kn(v,E,t.top,g,y,I,e()<.5?0:Math.PI*.5))}else if(b<.5)q(n,Ax(v,E,t.top,2+e()*1.4,1.6+e()*1.2));else if(b<.62)q(n,xr(v,E,t.top,2+e()*1.2,1.4+e()*.9));else if(b<.74){const g=e()<.5?"x":"z";q(n,Ze(v,E,t.top,3.5+e()*4,g,!1))}else if(b<.84){const g=a[0].axis;q(n,Oa(v,E,t.top,4+e()*4,.8+e()*.5,g,!1))}else b<.92?q(n,ec(v,E,t.top,3.5+e()*3.5)):q(n,kn(v,E,t.top,2.6,2.2,2.4+e()*1.2,0))}}function ie(n,t,e,i,s){for(let r=0;r<s;r++){const a=(r+.7)/(s+.4),o=2.6+i()*2.2;e==="north"?q(n,Qr(t.x0+(t.x1-t.x0)*a,t.z0+.5,t.top+1,o)):e==="south"?q(n,Qr(t.x0+(t.x1-t.x0)*a,t.z1-.5,t.top+1,o)):e==="west"?q(n,Qr(t.x0+.5,t.z0+(t.z1-t.z0)*a,t.top+1,o)):q(n,Qr(t.x1-.5,t.z0+(t.z1-t.z0)*a,t.top+1,o))}}function kt(n,t,e,i){const s=t.top-3.2;e==="north"?q(n,jr(Aa(t),t.z0-.1,s,6,2.4,"north",i)):e==="south"?q(n,jr(Aa(t),t.z1+.1,s,6,2.4,"south",i)):e==="west"?q(n,jr(t.x0-.1,wa(t),s,6,2.4,"west",i)):q(n,jr(t.x1+.1,wa(t),s,6,2.4,"east",i))}const mi=te(-48,16,-14,14,0),qs=te(20,35.6,-11,11,-.6),Ys=te(41,55.8,-8,14,-1.2),Ks=te(61.8,77.5,-2,20,-2.2),Zs=te(83.8,100,2,24,-3.6),Ni=te(105,140,0,26,-3.6),$s=te(145,158,4,24,-3.6),Ch=te(153,158,4,14,-1.2),us=te(170.5,190,2,30,-2.2),fs=te(178,198,35.6,50,-2.8),So=te(178,198,55.5,64,-3.4),ds=te(178,198,64,79,-1.4),ps=te(153,172.6,64,80,-2),Js=te(130,142.5,64,82,-1),ta=te(112,124.5,66,84,-1.6),Ui=te(84,103,68,90,-1.6),Qs=te(62,78.4,74,90,-3.2),js=te(40,55.8,74,90,-4.6),Ph=te(40,45,77,87,-1.6),tr=te(20,35,74,92,-1.6),Lh=te(20,25,77,87,1.4),ea=te(2,15,76,94,1.4),Ih=te(2,7,78,88,3.8),ms=te(-26,-3,72,94,2),gs=te(-53,-31,72,94,.4),Fi=te(-82,-58,72,106,-1.2),_s=te(-82,-58,111,142,-2.8),er=te(-84,-56,147,180,-4.4),Dh=te(-75,-65,175,180,-1.4),Wn=te(-82,-58,180,200,.6),pe=0,wl=2,_a=5,sn=8,ln=6.95,hn=73.55,Ut=82,oe=-70;function wx(n,t){he(n,mi,["north","south","west"],"roof-deck"),Se(n,mi,"east",16,pe),q(n,Ee(-45.4,-4.5,0,4.4,4,3.2,"east")),q(n,xr(-42.2,-4.5,0,2.6,2)),q(n,Pe(-38,8.5,0,6.2)),q(n,xr(-34.5,8,0,3,2.2)),q(n,Ei(-35.4,5.2,0,Math.PI*.5)),q(n,ii(-41,-10.5,0,3.2,2.6,.8,Math.PI*.5)),q(n,Pe(-20,-9.5,0,5)),q(n,ec(-28,11,0,5.5)),q(n,Ei(-2,pe,0,0)),q(n,On(Fn(-2,pe-2.6,3,"north"),0)),q(n,On(Fn(-2,pe+2.6,3,"south"),0)),q(n,Oa(8,pe+2,1.15,16,.95,"z",!0)),q(n,kn(8,pe-6.5,0,2.2,1.6,1.15,0)),q(n,kn(8,pe+10,0,2.4,1.8,1,0)),ue(n,mi,t,{axis:"x",line:pe,half:3.8},5,.5),ie(n,mi,"north",t,3),ie(n,mi,"south",t,3),kt(n,mi,"north",!0),kt(n,mi,"south",!1),kt(n,mi,"west",!0)}function Rx(n,t){he(n,qs,["north","south"],"roof-first"),Se(n,qs,"east",12,wl),q(n,Ee(32,-8.2,-.6,3.6,3.4,2.9,"west")),q(n,Pe(24,8,-.6,4.6)),ue(n,qs,t,{axis:"x",line:1,half:3.6},4.2,.7),ie(n,qs,"south",t,2),kt(n,qs,"south",!0)}function Cx(n,t){he(n,Ys,["north","south"],"roof-leap-a"),Se(n,Ys,"east",12,_a),q(n,ii(44,11.5,-1.2,3.4,2.8,.9,0)),q(n,kn(50,12.4,-1.2,2.8,2,1.2,0)),ue(n,Ys,t,{axis:"x",line:3.5,half:3.8},4.2,.72),ie(n,Ys,"north",t,2),kt(n,Ys,"north",!1),he(n,Ks,["north","south"],"roof-leap-b"),Se(n,Ks,"east",12,sn),q(n,Pe(66,17.5,-2.2,5.4)),q(n,Ee(74.5,.6,-2.2,3.4,3.2,2.8,"south")),ue(n,Ks,t,{axis:"x",line:6.5,half:3.8},4.2,.72),ie(n,Ks,"south",t,2),kt(n,Ks,"south",!0),he(n,Zs,["north","south"],"roof-leap-c"),Se(n,Zs,"east",12,sn),q(n,Ei(92,20.5,-3.6,0)),q(n,un(92,22.6,12,"x",-3.6,!1)),ue(n,Zs,t,{axis:"x",line:sn,half:3.8},4.2,.7),ie(n,Zs,"south",t,2),kt(n,Zs,"north",!0)}function Px(n,t){he(n,Ni,["north","south"],"roof-vents"),Se(n,Ni,"east",14,sn);const e=[114,124,133];for(let i=0;i<e.length;i++)q(n,Oa(e[i],10,-3.6+1.15,16,.95,"z",!0)),q(n,On(Fn(e[i],10-8.2,2.4,"north"),-3.6)),q(n,On(Fn(e[i],10+8.2,2.4,"south"),-3.6));q(n,kn(119,sn-5.5,-3.6,2.6,1.8,1.15,0)),q(n,kn(128.5,sn+6,-3.6,2.6,1.8,1.25,0)),q(n,Pe(109,23,-3.6,6.8)),q(n,Ee(136.5,3.4,-3.6,4.2,3.8,3,"west")),q(n,un(122,24.6,20,"x",-3.6,!1)),q(n,Ze(122,2.6,-3.6,26,"x",!1)),ue(n,Ni,t,{axis:"x",line:sn,half:4.2},4.6,.68),ie(n,Ni,"south",t,2),ie(n,Ni,"north",t,3),kt(n,Ni,"north",!0),kt(n,Ni,"south",!1)}function Lx(n,t){he(n,$s,["north","south"],"roof-span"),q(n,ii(148,9,-3.6,10,5,2.4,0)),lr(n,Ch,"roof-span-pad"),Se(n,Ch,"east",9,9),q(n,vf({x:167.5,z:6,baseY:-11,length:16,height:14.4,axis:"x",thickness:.5})),n.push({pos:[156.15,-11+14.4*.5,6],size:[6.7,14.4,.5],mat:"concrete",tag:"wallrun-leadin"}),n.push({pos:[156.15,-11+14.4+.1,6],size:[6.7,.2,.72],mat:"roofEdge",tag:"wallrun-cap"}),q(n,tc({x:167,z:25.5,w:14,d:.8,top:-1,parapet:0,facade:"concrete",tag:"blade"})),q(n,Pe(150.5,21,-3.6,5.8)),q(n,Ee(155.5,19.5,-3.6,3.6,3.4,2.8,"west")),q(n,Ze(151.5,16.5,-3.6,12,"x",!0)),ue(n,$s,t,{axis:"x",line:9,half:5.6},4.2,.72),ie(n,$s,"south",t,2),kt(n,$s,"south",!0),kt(n,$s,"west",!1),he(n,us,["north","east"],"roof-span-far"),Se(n,us,"south",14,184),q(n,Pe(187,6,-2.2,7.4)),q(n,Ee(178.5,26.5,-2.2,4.2,3.8,3.1,"north")),q(n,un(179,3.4,14,"x",-2.2,!1)),q(n,Ze(180,27,-2.2,18,"x",!0)),ue(n,us,t,[{axis:"x",line:9,half:5.2},{axis:"z",line:186,half:4.6}],4.6,.6),ie(n,us,"north",t,3),kt(n,us,"east",!0),kt(n,us,"north",!1)}function Ix(n,t){he(n,fs,["east","west"],"roof-turn-a"),Se(n,fs,"south",14,190),q(n,Ze(183.5,43,-2.8,13,"z",!0)),q(n,Ei(196,40,-2.8,0)),q(n,Ee(181.5,47,-2.8,3.8,3.6,3,"east")),ue(n,fs,t,{axis:"z",line:189,half:5},4.2,.72),ie(n,fs,"east",t,4),kt(n,fs,"east",!0),kt(n,fs,"west",!1),he(n,So,["east","west"],"roof-turn-b"),q(n,Ze(184,60,-3.4,7,"z",!0)),ue(n,So,t,{axis:"z",line:190,half:5.4},4,.6),kt(n,So,"west",!0),he(n,ds,["south","east"],"roof-corner"),Se(n,ds,"west",13,72),q(n,Pe(194,76,-1.4,6.6)),q(n,Ee(195,68.5,-1.4,4,3.6,3,"west")),q(n,Ze(186,77,-1.4,14,"x",!0)),q(n,un(181,77.4,12,"z",-1.4,!1)),ue(n,ds,t,[{axis:"z",line:190.5,half:4.8},{axis:"x",line:hn,half:5}],4.4,.58),ie(n,ds,"south",t,3),kt(n,ds,"south",!0),kt(n,ds,"east",!1)}function Dx(n,t){q(n,Ei(184.5,hn,-1.4,Math.PI*.5)),he(n,ps,["north","south"],"roof-combo"),Se(n,ps,"west",12,hn),q(n,Oa(164,72,-2+1.15,12,.95,"z",!0)),q(n,On(Fn(164,72-6.2,2.4,"north"),-2)),q(n,On(Fn(164,72+6.2,2.4,"south"),-2)),q(n,kn(168.5,hn+5.5,-2,2.6,1.8,1.2,0)),q(n,Pe(158,78,-2,6)),q(n,Ee(170,66.5,-2,4,3.6,3,"north")),q(n,vf({x:145.5,z:72.6,baseY:-9,length:12,height:13,axis:"x",thickness:.5})),n.push({pos:[155.25,-9+13*.5,72.6],size:[7.5,13,.5],mat:"concrete",tag:"wallrun-leadin"}),n.push({pos:[155.25,4+.1,72.6],size:[7.5,.2,.72],mat:"roofEdge",tag:"wallrun-cap"}),ue(n,ps,t,{axis:"x",line:hn,half:5.2},4.4,.66),ie(n,ps,"south",t,3),kt(n,ps,"south",!0),kt(n,ps,"north",!1),he(n,Js,["north","south"],"roof-combo-far"),Se(n,Js,"west",12,74),q(n,Pe(133,80,-1,5.6)),q(n,Ee(138,67,-1,3.8,3.4,2.9,"north")),q(n,Ze(136,80.6,-1,11,"x",!0)),ue(n,Js,t,{axis:"x",line:73.8,half:5.4},4.4,.6),ie(n,Js,"south",t,2),kt(n,Js,"south",!0),he(n,ta,["north","south"],"roof-combo-w"),q(n,ii(118,80,-1.6,3.6,3,1,Math.PI*.5)),q(n,un(118,68.4,10,"x",-1.6,!1)),q(n,kn(115,78.5,-1.6,2.4,1.8,1.1,0)),ue(n,ta,t,{axis:"x",line:74,half:4.6},4,.62),ie(n,ta,"south",t,2),kt(n,ta,"north",!0),q(n,bx(112,74,103,74,-1.6,2.4)),q(n,un(107.5,72.78,9,"x",-1.6,!1)),q(n,un(107.5,75.22,9,"x",-1.6,!1))}function Nx(n,t){he(n,Ui,["north","south"],"roof-final-1"),Se(n,Ui,"west",14,Ut),q(n,Pe(99,87,-1.6,6.4)),q(n,Ee(97,70.5,-1.6,4.2,3.8,3.1,"west")),q(n,Ze(93,70.2,-1.6,16,"x",!0)),q(n,un(88,88.4,12,"x",-1.6,!1)),ue(n,Ui,t,[{axis:"x",line:74,half:4.2},{axis:"x",line:Ut,half:4.6}],4.4,.64),ie(n,Ui,"south",t,3),ie(n,Ui,"north",t,2),kt(n,Ui,"north",!0),kt(n,Ui,"south",!1),he(n,Qs,["north","south"],"roof-final-2"),Se(n,Qs,"west",14,Ut),q(n,Ei(74,88,-3.2,0)),q(n,Ee(66,76.5,-3.2,3.8,3.4,2.9,"north")),ue(n,Qs,t,{axis:"x",line:Ut,half:5},4.2,.66),ie(n,Qs,"south",t,2),kt(n,Qs,"south",!0),he(n,js,["north","south"],"roof-final-3"),q(n,ii(51,Ut,-4.6,8,6,3,Math.PI)),lr(n,Ph,"roof-final-3-pad"),Se(n,Ph,"west",8,Ut),q(n,Pe(53,88,-4.6,7)),q(n,Ee(44,76.5,-4.6,3.8,3.4,2.9,"east")),q(n,Ze(48,88.6,-4.6,13,"x",!0)),ue(n,js,t,{axis:"x",line:Ut,half:5.4},4.2,.6),ie(n,js,"north",t,2),kt(n,js,"north",!0),kt(n,js,"south",!1),he(n,tr,["north","south"],"roof-final-4"),q(n,ii(31,Ut,-1.6,8,6,3,Math.PI)),lr(n,Lh,"roof-final-4-pad"),Se(n,Lh,"west",8,Ut),q(n,Pe(33,90,-1.6,6.2)),q(n,Ee(26,76,-1.6,4,3.6,3,"north")),q(n,un(27,90.4,12,"x",-1.6,!1)),ue(n,tr,t,{axis:"x",line:Ut,half:5.4},4.4,.62),ie(n,tr,"south",t,3),kt(n,tr,"south",!0),kt(n,tr,"north",!1),he(n,ea,["north","south"],"roof-final-5"),q(n,ii(12,Ut,1.4,8,5,2.4,Math.PI)),lr(n,Ih,"roof-final-5-pad"),Se(n,Ih,"west",8,Ut),q(n,Ee(12,92,1.4,3.6,3.2,2.8,"west")),q(n,Ze(9,92.6,1.4,11,"x",!0)),ue(n,ea,t,{axis:"x",line:Ut,half:5.6},4.2,.55),ie(n,ea,"north",t,2),kt(n,ea,"north",!0),he(n,ms,["north","south"],"roof-final-6"),Se(n,ms,"west",14,Ut),q(n,Pe(-8.5,90.5,2,6)),q(n,Ee(-20,75.2,2,4,3.4,3,"east")),q(n,Ze(-14,73.4,2,15,"x",!0)),q(n,un(-14,92.6,13,"x",2,!1)),q(n,kn(-6,75.5,2,2.6,1.8,1.15,0)),ue(n,ms,t,{axis:"x",line:Ut,half:5.2},4.2,.62),ie(n,ms,"north",t,2),kt(n,ms,"north",!0),kt(n,ms,"south",!1),he(n,gs,["north","south"],"roof-final-7"),Se(n,gs,"west",14,Ut),q(n,Pe(-48,90.5,.4,6.6)),q(n,ii(-36,91,.4,3.6,3,1,Math.PI*.5)),q(n,Ee(-35,75.2,.4,3.8,3.4,2.9,"west")),q(n,Ze(-42,73.6,.4,14,"x",!0)),q(n,Ei(-50,88.5,.4,0)),ue(n,gs,t,{axis:"x",line:Ut,half:5.2},4.2,.6),ie(n,gs,"south",t,3),kt(n,gs,"south",!0),kt(n,gs,"north",!1),he(n,Fi,["north","west"],"roof-final-8"),Se(n,Fi,"south",16,oe),q(n,On(Fn(oe+5.2,91,14,"west"),Fi.top)),q(n,Pe(-78,76,-1.2,7)),q(n,Ee(-77.5,99,-1.2,4.2,3.8,3.1,"east")),q(n,Ei(-61.5,100,-1.2,0)),q(n,Ze(-80.4,91,-1.2,16,"z",!0)),q(n,un(-59.6,97,14,"z",-1.2,!1)),q(n,xr(-62,90,-1.2,3,2.2)),ue(n,Fi,t,[{axis:"x",line:Ut,half:5},{axis:"z",line:oe,half:5.6}],4.4,.6),ie(n,Fi,"north",t,3),kt(n,Fi,"north",!0),kt(n,Fi,"west",!1),he(n,_s,["east","west"],"roof-final-9"),Se(n,_s,"south",16,oe),q(n,Pe(-78,138,-2.8,6.2)),q(n,Ee(-61.5,116.5,-2.8,3.8,3.4,2.9,"west")),q(n,Ze(-79.6,126,-2.8,20,"z",!0)),q(n,kn(-62.5,132,-2.8,2.6,1.8,1.2,0)),q(n,un(-78.5,112.8,6,"x",-2.8,!1)),ue(n,_s,t,{axis:"z",line:oe,half:5.4},4.2,.62),ie(n,_s,"east",t,3),kt(n,_s,"east",!0),kt(n,_s,"west",!1),he(n,er,["east","west"],"roof-final-10"),q(n,ii(oe,170,-4.4,8,5,3,-Math.PI*.5)),lr(n,Dh,"roof-final-10-pad"),Se(n,Dh,"south",8,oe),q(n,Pe(-80,152,-4.4,7.4)),q(n,Ee(-59.5,151.5,-4.4,4,3.6,3,"west")),q(n,Ze(-82,163,-4.4,24,"z",!0)),q(n,un(-80,148.8,6,"x",-4.4,!1)),q(n,xr(-61,157,-4.4,2.8,2.2)),ue(n,er,t,{axis:"z",line:oe,half:5.6},4.2,.58),ie(n,er,"east",t,3),kt(n,er,"east",!0),kt(n,er,"west",!0)}function Ux(n,t){he(n,Wn,["south","east","west"],"roof-finish");const e=oe,i=186,s=Wn.top;for(let r=-1;r<=1;r+=2)n.push({pos:[e+r*4.2,s+2.6,i],size:[.7,5.2,.7],mat:"red",tag:"finish-gate"}),n.push({pos:[e+r*4.2,s+.18,i],size:[1.3,.36,1.3],mat:"redDark",tag:"finish-gate-base"});n.push({pos:[e,s+5.6,i],size:[9.8,.9,.9],mat:"red",tag:"finish-gate"}),n.push({pos:[e,s+4.3,i+.05],size:[8.4,1.7,.14],mat:"redDark",solid:!1,castShadow:!1,tag:"finish-banner"}),n.push({pos:[e,s+.04,i],size:[8.4,.08,.5],mat:"red",tag:"finish-threshold"}),q(n,Pe(-77,192.5,s,8.2)),q(n,ec(-63,195,s,9.5)),q(n,Ee(-61,190.5,s,4.4,4,3.2,"north")),q(n,un(-80.4,190,12,"z",s,!1)),ue(n,Wn,t,{axis:"z",line:oe+1,half:5.8},4.4,.55),ie(n,Wn,"south",t,3),ie(n,Wn,"east",t,2),kt(n,Wn,"south",!0),kt(n,Wn,"east",!0),kt(n,Wn,"west",!0)}function xf(n,t){return Math.atan2(-n,-0)}const nr=xf(1),Nh=xf(-1);function Fx(){return[{id:0,spawn:[-44,0,pe],yaw:nr,trigger:[-44,1,pe],triggerSize:[2.4,2.4,2.4],name:"THE DECK"},{id:1,spawn:[22,-.6,pe],yaw:nr,trigger:[22,2.4,pe],triggerSize:[3,6,14],name:"FIRST GAP"},{id:2,spawn:[86,-3.6,sn],yaw:nr,trigger:[86,-.6,sn],triggerSize:[3,6,14],name:"SKYLINE LEAP"},{id:3,spawn:[107,-3.6,sn],yaw:nr,trigger:[107,-.6,sn],triggerSize:[3,6,14],name:"THE VENTS"},{id:4,spawn:[174,-2.2,9],yaw:nr,trigger:[174,.8,9],triggerSize:[3,6,14],name:"THE SPAN"},{id:5,spawn:[192,-1.4,72.4],yaw:Nh,trigger:[191,1.6,70],triggerSize:[14,6,3],name:"THE COMBINATION"},{id:6,spawn:[94,-1.6,78],yaw:Nh,trigger:[94,1.4,78],triggerSize:[3,6,14],name:"FINAL SPRINT"}]}function Ox(){return[{pos:[-40,1.6,pe],size:[16,5,20],text:"WASD to move  ·  SHIFT to sprint"},{pos:[-7,1.6,pe],size:[9,5,14],text:"E to vault the red cabinet"},{pos:[3.2,1.6,pe],size:[8,5,14],text:"CTRL to slide under the duct"},{pos:[13,1.6,pe],size:[6,5,14],text:"SPACE to jump  ·  red marks the take-off"},{pos:[31,1,1],size:[9,5,14],text:"R restarts at the last checkpoint"},{pos:[92,-2,sn],size:[10,5,14],text:"Chain the slides - keep the speed"},{pos:[147,-2,8],size:[8,5,14],text:"Up the red ramp, then jump at the striped wall"},{pos:[162,1.2,ln],size:[18,8,9],text:"Hold W along the wall  ·  SPACE to leave it"},{pos:[190,-1.6,60],size:[14,5,8],text:"Jump into the ledge to pull yourself up"},{pos:[188,.8,hn],size:[11,5,10],text:"Vault, slide, wall run - do not stop"},{pos:[53,-2.6,Ut],size:[11,6,12],text:"The red ramps give you the height"},{pos:[9,3.6,Ut],size:[12,6,14],text:"Three roofs down from here - do not brake"},{pos:[-67,-.4,90],size:[16,6,14],text:"Round the corner - follow the red kerb"},{pos:[oe,-3.6,167],size:[12,6,16],text:"Last gap - up the ramp, then pull up onto the tower"}]}function nt(n,t,e,i,s,r){const a={pos:[n,t,e]};return i!==void 0&&(a.action=i),s!==void 0&&(a.actionAt=s),r!==void 0&&(a.radius=r),a}const _e=1.6,ve=1.2;function Bx(){return[nt(-44,0,pe,void 0,void 0,3),nt(-32,0,pe),nt(-20,0,pe),nt(-12,0,pe),nt(-1,0,pe,"vault",2.6,1.8),nt(8,0,pe,"slide",3,2.4),nt(16,0,pe,"jump",_e,ve),nt(21.2,-.6,pe),nt(28,-.6,1),nt(35.6,-.6,wl,"jump",_e,ve),nt(42.2,-1.2,wl),nt(48,-1.2,_a),nt(55.8,-1.2,_a,"jump",_e,ve),nt(63.2,-2.2,_a),nt(70,-2.2,sn),nt(77.5,-2.2,sn,"jump",_e,ve),nt(85.2,-3.6,sn),nt(92,-3.6,ln),nt(100,-3.6,ln,"jump",_e,ve),nt(106.2,-3.6,ln),nt(114,-3.6,ln,"slide",3,2.4),nt(124,-3.6,ln,"slide",3,2.4),nt(133,-3.6,ln,"slide",3,2.4),nt(140,-3.6,ln,"jump",_e,ve),nt(146.2,-3.6,ln),nt(151,-2.2,ln),nt(154.5,-1.2,ln),nt(158,-1.2,ln,"jump",_e,ve),nt(160.5,-.6,ln,void 0,void 0,2),nt(169,-.3,ln,"wallrun",3,2.5),nt(173,-2.2,9,void 0,void 0,4),nt(179,-2.2,12),nt(183,-2.2,17),nt(186,-2.2,24),nt(186,-2.2,30,"jump",_e,ve),nt(186,-2.8,36.8),nt(190,-2.8,44),nt(190,-2.8,50,"jump",_e,ve),nt(190,-3.4,57.2),nt(190,-3.4,62.6,"jump",_e,ve),nt(190,-1.4,65.5,"mantle",3.5,3),nt(190,-1.4,70),nt(192,-1.4,73),nt(187,-1.4,hn),nt(183.5,-1.4,hn,"vault",2.6,1.8),nt(178,-1.4,hn,"jump",_e,ve),nt(171.4,-2,hn),nt(164,-2,hn,"slide",3,2.4),nt(153,-2,hn,"jump",_e,ve),nt(150.5,-1.5,hn,void 0,void 0,2),nt(144,-1.2,hn,"wallrun",3,2.5),nt(138.5,-1,74.5,void 0,void 0,3.5),nt(134,-1,74),nt(130,-1,74,"jump",_e,ve),nt(122.8,-1.6,74),nt(112,-1.6,74),nt(103,-1.6,74),nt(94,-1.6,78),nt(90,-1.6,Ut),nt(84,-1.6,Ut,"jump",_e,ve),nt(77.2,-3.2,Ut),nt(70,-3.2,Ut),nt(62,-3.2,Ut,"jump",_e,ve),nt(54.2,-4.6,Ut),nt(52,-4.6,Ut),nt(43,-1.6,Ut),nt(40,-1.6,Ut,"jump",_e,ve),nt(33.8,-1.6,Ut),nt(32,-1.6,Ut),nt(23,1.4,Ut),nt(20,1.4,Ut,"jump",_e,ve),nt(13.8,1.4,Ut),nt(4.5,3.8,Ut),nt(2.6,3.8,Ut,"jump",_e,ve),nt(-3.8,2,Ut),nt(-12,2,Ut),nt(-20,2,Ut),nt(-26,2,Ut,"jump",_e,ve),nt(-31.8,.4,Ut),nt(-40,.4,Ut),nt(-47.5,.4,Ut),nt(-53,.4,Ut,"jump",_e,ve),nt(-58.8,-1.2,Ut),nt(-64,-1.2,84,void 0,void 0,3),nt(-68,-1.2,89,void 0,void 0,3),nt(oe,-1.2,96),nt(oe,-1.2,106,"jump",_e,ve),nt(oe,-2.8,111.8),nt(oe,-2.8,120),nt(oe,-2.8,128),nt(oe,-2.8,135),nt(oe,-2.8,142,"jump",_e,ve),nt(oe,-4.4,147.8),nt(oe,-4.4,155),nt(oe,-4.4,162),nt(oe,-4.4,168.2),nt(oe,-1.4,177.5),nt(oe,-1.4,179.4,"jump",_e,ve),nt(oe,.6,183.5,"mantle",3.5,3),nt(oe,.6,186,void 0,void 0,3)]}function kx(){const n=[],t=Ls(84900385);return wx(n,t),Rx(n,t),Cx(n,t),Px(n,t),Lx(n,t),Ix(n,t),Dx(n,t),Nx(n,t),Ux(n,t),{name:"ROOFTOP FLOW",brushes:n,checkpoints:Fx(),finish:{trigger:[oe,Wn.top+3.2,186],triggerSize:[16,7.5,2.6],deckY:Wn.top},hints:Ox(),route:Bx(),menuCamera:{pos:[-66,15,-34],target:[26,-2,7]},bounds:{min:[-88,-16,-24],max:[208,22,206]}}}const Pn=kx();function zx(n,t=!1){const e=n[0].index!==null,i=new Set(Object.keys(n[0].attributes)),s=new Set(Object.keys(n[0].morphAttributes)),r={},a={},o=n[0].morphTargetsRelative,l=new mn;l.morphTargetsRelative=o;let c=0;for(let h=0;h<n.length;++h){const f=n[h];let u=0,d=0;if(e!==(f.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const _ in f.attributes){if(!i.has(_))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+_+'" attribute exists among all geometries, or in none of them.'),null;r[_]===void 0&&(r[_]=[]),r[_].push(f.attributes[_]),u++}if(u!==i.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(o!==f.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const _ in f.morphAttributes){if(!s.has(_))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(f.morphAttributes[_].length!==n[0].morphAttributes[_].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+_+'" morph attribute.'),null;a[_]===void 0&&(a[_]=[]),a[_].push(f.morphAttributes[_]),d++}if(d!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(t){let _;if(e)_=f.index.count;else if(f.attributes.position!==void 0)_=f.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,_,h),c+=_}}if(e){let h=0;const f=[];for(let u=0;u<n.length;++u){const d=n[u].index;for(let _=0;_<d.count;++_)f.push(d.getX(_)+h);h+=n[u].attributes.position.count}l.setIndex(f)}for(const h in r){const f=Uh(r[h]);if(!f)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,f)}for(const h in a){const f=a[h][0].length;if(f!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let u=0;u<f;++u){const d=[];for(let M=0;M<a[h].length;++M)d.push(a[h][M][u]);const _=Uh(d);if(!_)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(_)}}}return l}function Uh(n){let t,e,i,s=-1,r=0;for(let c=0;c<n.length;++c){const h=n[c];if(t===void 0&&(t=h.array.constructor),t!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=h.itemSize),e!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(i===void 0&&(i=h.normalized),i!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=h.gpuType),s!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*e}const a=new t(r),o=new ai(a,e,i);let l=0;for(let c=0;c<n.length;++c){const h=n[c];if(h.isInterleavedBufferAttribute){const f=l/e;for(let u=0,d=h.count;u<d;u++)for(let _=0;_<e;_++){const M=h.getComponent(u,_);o.setComponent(u+f,_,M)}}else a.set(h.array,l);l+=h.count*e}return s!==void 0&&(o.gpuType=s),o}const Eo=1e-4,Rl=14163748,Hx=7223868,Gx=new H(0,1,0);function Vx(n,t,e,i){const s=n.getAttribute("uv"),r=s.array,a=[i,e,i,e,t,i,t,i,t,e,t,e];for(let o=0;o<6;o++){const l=a[o*2],c=a[o*2+1];for(let h=0;h<4;h++){const f=(o*4+h)*2;r[f]*=l,r[f+1]*=c}}s.needsUpdate=!0}function Mf(n,t,e,i,s,r,a,o,l){const c=n.clone();return Vx(c,s,r,a),l.q.setFromAxisAngle(Gx,o),l.p.set(t,e,i),l.s.set(s,r,a),l.m.compose(l.p,l.q,l.s),c.applyMatrix4(l.m),c}function Sf(){return{m:new se,q:new Ti,p:new H,s:new H}}function Ef(n){if(n.length===0)return null;let t;if(n.length===1)t=n[0];else{t=zx(n,!1);for(let e=0;e<n.length;e++)n[e].dispose()}return n.length=0,t===null?null:(t.computeBoundingSphere(),t.computeBoundingBox(),t)}function Wx(n,t){const e=new fn;e.name="level";const i=new tn(1,1,1),s=Sf(),r=new Map,a=n.brushes;for(let o=0;o<a.length;o++){const l=a[o],c=l.solid!==!1,h=l.castShadow!==void 0?l.castShadow:c,f=l.receiveShadow!==!1,u=`${l.mat}|${h?1:0}`;let d=r.get(u);d===void 0&&(d={mat:l.mat,cast:h,parts:[],receiveVotes:0,total:0},r.set(u,d));const _=Math.max(Eo,Math.abs(l.size[0])),M=Math.max(Eo,Math.abs(l.size[1])),m=Math.max(Eo,Math.abs(l.size[2]));d.parts.push(Mf(i,l.pos[0],l.pos[1],l.pos[2],_,M,m,l.rotY!==void 0?l.rotY:0,s)),d.total++,f&&d.receiveVotes++}return r.forEach((o,l)=>{const c=Ef(o.parts);if(c===null)return;const h=new Je(c,t.get(o.mat));h.name=`level-${l}`,h.castShadow=o.cast,h.receiveShadow=o.receiveVotes*2>=o.total,h.matrixAutoUpdate=!1,h.updateMatrix(),e.add(h)}),i.dispose(),e}function Fh(n){const t=new tn(1,1,1),e=Sf(),i=[];for(let r=0;r<n.length;r++){const a=n[r];i.push(Mf(t,a.x,a.y,a.z,a.w,a.h,a.d,0,e))}const s=Ef(i);return t.dispose(),s}function Xx(){return[{x:-2.4,y:.03,z:0,w:.78,h:.06,d:.78},{x:2.4,y:.03,z:0,w:.78,h:.06,d:.78},{x:-2.4,y:3.6*.5,z:0,w:.16,h:3.6,d:.16},{x:2.4,y:3.6*.5,z:0,w:.16,h:3.6,d:.16},{x:0,y:3.6+.09,z:0,w:2.4*2+.34,h:.18,d:.18},{x:0,y:3.6-.33,z:0,w:1.25,h:.62,d:.07},{x:0,y:3.6+1.18,z:0,w:.1,h:2,d:.1},{x:0,y:3.6+2.36,z:0,w:.38,h:.38,d:.38}]}function qx(n,t){return[{x:-n,y:.07,z:0,w:1.5,h:.14,d:1.5},{x:n,y:.07,z:0,w:1.5,h:.14,d:1.5},{x:-n,y:t*.5,z:0,w:.52,h:t,d:.52},{x:n,y:t*.5,z:0,w:.52,h:t,d:.52},{x:0,y:t+.38,z:0,w:n*2+1.1,h:.76,d:.62},{x:0,y:t-.62,z:0,w:n*2-1.1,h:.5,d:.14},{x:-n+.9,y:t*.55,z:0,w:.22,h:t*.7,d:.22},{x:n-.9,y:t*.55,z:0,w:.22,h:t*.7,d:.22},{x:0,y:t+1.26,z:0,w:.34,h:1,d:.34}]}function Oh(n){const t=new Hi({color:Rl,roughness:.42,metalness:.06,emissive:new Lt(Rl),emissiveIntensity:.2});return t.name="rf-marker",t.envMapIntensity=.35,n!==null&&(t.envMap=n),t.userData.ownedByGroup=!0,t}function Yx(n,t){const e=new fn;e.name="markers";const i=[],s=t.get("red"),r=s instanceof Hi?s.envMap:null,a=n.checkpoints.length>0?Fh(Xx()):null;if(a!==null)for(let p=0;p<n.checkpoints.length;p++){const v=n.checkpoints[p],E=Oh(r),T=new Je(a,E);T.castShadow=!0,T.receiveShadow=!0;const w=new fn;w.name=`checkpoint-${v.id}`,w.position.set(v.trigger[0],v.spawn[1],v.trigger[2]),w.rotation.y=v.yaw,w.add(T),e.add(w),i.push({id:v.id,root:w,material:E,glow:0,phase:p*.7})}const o=n.finish,l=Math.abs(o.triggerSize[0])>=Math.abs(o.triggerSize[2]),c=Math.abs(l?o.triggerSize[0]:o.triggerSize[2]),h=Math.max(3.6,c*.5+1.5),f=Fh(qx(h,7));if(f!==null){const p=Oh(r),v=new Je(f,p);v.castShadow=!0,v.receiveShadow=!0;const E=new fn;E.name="finish-gate",E.position.set(o.trigger[0],o.deckY,o.trigger[2]),E.rotation.y=l?0:-Math.PI*.5,E.add(v),e.add(E),i.push({id:-1,root:E,material:p,glow:1,phase:.35})}const u=n.checkpoints.length,d=new Lt(Rl),_=new Lt(Hx);let M=-1;const m=(p,v)=>{const E=M<0||p<M?.016666666666666666:Zt(p-M,0,.25);M=p;const T=v+1,w=v>=u-1;for(let b=0;b<i.length;b++){const g=i[b];let y;g.id<0?y=w?1:.55:g.id<=v?y=0:g.id===T?y=1:y=.3,g.glow=vi(g.glow,y,3.4,E);const I=.5+.5*Math.sin(p*1.85+g.phase),A=Math.max(0,g.glow-.45)/.55;g.material.emissiveIntensity=wt(.05,.55+.5*I,g.glow),g.material.color.lerpColors(_,d,Math.min(1,.35+g.glow*.65)),g.root.scale.y=wt(.84,1,g.glow)+.025*I*A}};return m(0,0),{group:e,update:m}}const Bh=["map","normalMap","roughnessMap","metalnessMap","aoMap","emissiveMap","alphaMap","bumpMap"];function Kx(n){if(n.userData===void 0||n.userData.ownedByGroup!==!0)return;const t=n;for(let e=0;e<Bh.length;e++){const i=t[Bh[e]];i instanceof Ge&&i.dispose()}n.dispose()}function kh(n){const t=new Set,e=new Set;n.traverse(i=>{const s=i;if(s.geometry instanceof mn&&t.add(s.geometry),Array.isArray(s.material))for(let r=0;r<s.material.length;r++)e.add(s.material[r]);else s.material!==void 0&&e.add(s.material);s.isInstancedMesh===!0&&typeof s.dispose=="function"&&s.dispose()}),t.forEach(i=>i.dispose()),e.forEach(Kx),n.clear(),n.removeFromParent()}const Zx={roof:16251385,roofEdge:15593713,concrete:14475748,wall:15659507,glass:8366542,metal:14080733,darkMetal:4870744,red:13112860,redDark:9310486,rubber:2830131,sign:16184302},$x=15922678,Jx=8103625,Qx=14833951,jx=5351347;function tM(n,t){const e=new Float32Array(n*n);for(let i=0;i<e.length;i++)e[i]=t();return e}function eM(n,t,e,i){const s=e*t,r=i*t,a=Math.floor(s),o=Math.floor(r),l=s-a,c=r-o,h=l*l*(3-2*l),f=c*c*(3-2*c),u=(a%t+t)%t,d=(u+1)%t,_=(o%t+t)%t,M=(_+1)%t,m=n[_*t+u],p=n[_*t+d],v=n[M*t+u],E=n[M*t+d];return(m*(1-h)+p*h)*(1-f)+(v*(1-h)+E*h)*f}function Is(n,t,e){let i=0,s=0;for(let r=0;r<n.length;r++){const a=n[r];i+=eM(a.lat,a.n,t,e)*a.amp,s+=a.amp}return i/s}function Ds(n,t,e){const i=[];let s=1;for(let r=0;r<t.length;r++)i.push({lat:tM(t[r],n),n:t[r],amp:s}),s*=e;return i}function yf(n,t){const e=document.createElement("canvas");return e.width=n,e.height=t,e}function Ns(n){const t=n.getContext("2d");if(t===null)throw new Error("Materials: 2D canvas context unavailable");return t}function Ai(n,t){const e=yf(n,n),i=Ns(e),s=i.createImageData(n,n),r=s.data;for(let a=0,o=0;a<t.length;a++,o+=4){const l=Zt(Math.round(t[a]),0,255);r[o]=l,r[o+1]=l,r[o+2]=l,r[o+3]=255}return i.putImageData(s,0,0),e}function zh(n,t,e){const i=yf(n,n),s=Ns(i),r=s.createImageData(n,n),a=r.data,o=(l,c)=>t[(c%n+n)%n*n+(l%n+n)%n];for(let l=0;l<n;l++)for(let c=0;c<n;c++){const h=(o(c+1,l)-o(c-1,l))*e,f=(o(c,l+1)-o(c,l-1))*e,u=1/Math.sqrt(h*h+f*f+1),d=(l*n+c)*4;a[d]=Math.round((-h*u*.5+.5)*255),a[d+1]=Math.round((f*u*.5+.5)*255),a[d+2]=Math.round((u*.5+.5)*255),a[d+3]=255}return s.putImageData(r,0,0),i}function Ba(n,t,e){const i=Math.max(8,t>>4);n.fillStyle=`rgb(${e},${e},${e})`,n.fillRect(0,t-i,i,i)}function Hh(n,t,e,i,s){const r=Ds(t,[4,8,16,32],.55),a=new Float32Array(n*n);for(let o=0;o<n;o++)for(let l=0;l<n;l++){const c=Is(r,l/n,o/n)-.5,h=t()-.5;a[o*n+l]=e+c*2*i+h*2*s}return Ai(n,a)}function nM(n,t){const e=new Float32Array(n*n),i=n/t;for(let s=0;s<n;s++){const r=s%i/i,a=r<.78?1-r/.78:-.85;for(let o=0;o<n;o++){const l=Math.abs(o/n*2%1-.5)>.482?-.35:0;e[s*n+o]=a+l}}return e}function iM(n,t){const e=n/t,i=new Float32Array(n*n);for(let s=0;s<n;s++){const r=s%e/e,a=r<.78?wt(252,206,r/.78):wt(96,150,(r-.78)/.22);for(let o=0;o<n;o++){const l=Math.abs(o/n*2%1-.5)>.482?.78:1;i[s*n+o]=a*l}}return Ai(n,i)}function sM(n,t){const e=new Float32Array(n*n),i=n/t;for(let s=0;s<n;s++){const r=Math.abs(s%i/i-.5)*2;for(let a=0;a<n;a++){const o=Math.abs(a%i/i-.5)*2,l=Math.max(o,r);e[s*n+a]=l<.62?1:l>.84?0:1-(l-.62)/.22}}return e}function rM(n,t){const e=n/t,i=new Float32Array(n*n);for(let s=0;s<n;s++){const r=s%e/e-.5;for(let a=0;a<n;a++){const o=a%e/e-.5,l=Math.max(Math.abs(o),Math.abs(r))*2;l<.62?i[s*n+a]=198+(-o-r)*48:l>.84?i[s*n+a]=44:i[s*n+a]=wt(176,58,(l-.62)/.22)}}return Ai(n,i)}function aM(n,t){const e=new Float32Array(n*n),i=Ds(t,[8,24],.5);for(let r=0;r<n;r++){const a=1-r/n;let o;a>.34?o=wt(250,244,(a-.34)/.66):a>.12?o=232:a>.07?o=196:o=246;for(let l=0;l<n;l++){const c=Math.abs(l/n*4%1-.5)>.47?.93:1;e[r*n+l]=o*c+(Is(i,l/n,r/n)-.5)*5}}const s=Ai(n,e);return Ba(Ns(s),n,247),s}function oM(n,t){const e=new Float32Array(n*n),i=Ds(t,[6,20],.5);for(let r=0;r<n;r++){const a=1-r/n;let o;a>.3?o=wt(252,226,(a-.3)/.7):a>.14?o=168:a>.08?o=118:o=214;for(let l=0;l<n;l++){const c=Math.abs(l/n*2%1-.5)>.465?.7:1;e[r*n+l]=o*c+(Is(i,l/n,r/n)-.5)*8}}const s=Ai(n,e);return Ba(Ns(s),n,206),s}function lM(n,t){const e=new Float32Array(n*n),i=Ds(t,[6,20],.5);for(let r=0;r<n;r++){const a=1-r/n;let o,l;a>.88?(o=244,l=!1):a>.8?(o=162,l=!1):a>.2?(o=wt(96,148,(a-.2)/.6),l=!0):a>.11?(o=54,l=!1):(o=232,l=!1);for(let c=0;c<n;c++){const h=Math.abs(c/n*3%1-.5),f=l&&h>.44?2.1:1;e[r*n+c]=Zt(o*f,0,255)+(Is(i,c/n,r/n)-.5)*9}}const s=Ai(n,e);return Ba(Ns(s),n,226),s}function cM(n,t){const e=new Float32Array(n*n),i=Ds(t,[8,24],.5);for(let r=0;r<n;r++){const a=1-r/n,o=a>.24&&a<.68;for(let l=0;l<n;l++){let c;o?c=Math.abs(l/n*4%1-.5)>.3?246:wt(78,122,(a-.24)/.44):a>.68&&a<.74?c=176:c=250,e[r*n+l]=c+(Is(i,l/n,r/n)-.5)*6}}const s=Ai(n,e);return Ba(Ns(s),n,248),s}function hM(n,t){const e=new Float32Array(n);for(let r=0;r<n;r++)e[r]=t();const i=Ds(t,[8],1),s=new Float32Array(n*n);for(let r=0;r<n;r++)for(let a=0;a<n;a++){const o=(e[a]+e[(a+1)%n])*.5-.5;s[r*n+a]=243+o*18+(Is(i,a/n,r/n)-.5)*10}return Ai(n,s)}class uM{materials=new Map;textures=[];extras=[];white;glassCity;accent;disposed=!1;constructor(t,e){const i=Math.min(8,t.capabilities.getMaxAnisotropy()),s=Ls(jx),r=Hh(256,s,250,4.5,5.5),a=Hh(256,s,232,20,9),o=iM(128,8),l=zh(128,nM(128,8),1.6),c=rM(128,8),h=zh(128,sM(128,8),2.4),f=aM(256,s),u=oM(256,s),d=cM(256,s),_=lM(256,s),M=hM(128,s),m=(T,w,b,g)=>{const y=new Tl(T);return y.wrapS=zi,y.wrapT=zi,y.repeat.set(1/w,1/b),y.anisotropy=i,g&&(y.colorSpace=$e),y.needsUpdate=!0,this.textures.push(y),y},p=(T,w,b)=>{const g=new Hi({color:Zx[T],...w});return g.name=`rf-${T}`,g.envMapIntensity=b,e!==null&&(g.envMap=e),this.materials.set(T,g),g};p("roof",{roughness:.92,metalness:0,map:m(r,3,3,!0),roughnessMap:m(a,7,7,!1)},.1),p("roofEdge",{roughness:.88,metalness:0,map:m(r,1.5,1.5,!0)},.1),p("concrete",{roughness:.95,metalness:0,map:m(r,2.2,2.2,!0),roughnessMap:m(a,4.5,4.5,!1)},.09),p("wall",{roughness:.74,metalness:.03,map:m(f,3.6,3.6,!0)},.12);const v=p("glass",{roughness:.11,metalness:.5,map:m(u,3.6,3.6,!0)},1);v.dithering=!0,p("metal",{roughness:.35,metalness:.6,map:m(M,1.2,1.2,!0)},.7),p("darkMetal",{roughness:.45,metalness:.7,map:m(o,.62,.62,!0),normalMap:m(l,.62,.62,!1),normalScale:new Dt(.7,.7)},.5),p("red",{roughness:.45,metalness:.05,roughnessMap:m(a,2.4,2.4,!1)},.2),p("redDark",{roughness:.5,metalness:.08,map:m(o,.46,.46,!0),normalMap:m(l,.46,.46,!1),normalScale:new Dt(.85,.85)},.18),p("rubber",{roughness:.98,metalness:0,map:m(c,.44,.44,!0),normalMap:m(h,.44,.44,!1),normalScale:new Dt(1,1)},.1),p("sign",{roughness:.55,metalness:.05,roughnessMap:m(a,1.4,1.4,!1)},.2);const E=(T,w)=>{const b=new Tl(T);return b.wrapS=zi,b.wrapT=zi,b.anisotropy=i,b.colorSpace=$e,b.needsUpdate=!0,this.textures.push(b),b};this.white=new Hi({color:$x,roughness:.82,metalness:.02,map:E(d),vertexColors:!0}),this.white.name="rf-cityWhite",this.white.envMapIntensity=.13,this.glassCity=new Hi({color:Jx,roughness:.2,metalness:.42,map:E(_),vertexColors:!0}),this.glassCity.name="rf-cityGlass",this.glassCity.envMapIntensity=.95,this.glassCity.dithering=!0,this.accent=new Hi({color:Qx,roughness:.62,metalness:.04}),this.accent.name="rf-cityAccent",this.accent.envMapIntensity=.2,e!==null&&(this.white.envMap=e,this.glassCity.envMap=e,this.accent.envMap=e),this.extras.push(this.white,this.glassCity,this.accent)}get(t){const e=this.materials.get(t);if(e===void 0)throw new Error(`MaterialLibrary: unknown material key "${t}"`);return e}get cityWhite(){return this.white}get cityGlass(){return this.glassCity}get cityAccent(){return this.accent}dispose(){if(!this.disposed){this.disposed=!0,this.materials.forEach(t=>t.dispose()),this.materials.clear();for(let t=0;t<this.extras.length;t++)this.extras[t].dispose();this.extras.length=0;for(let t=0;t<this.textures.length;t++)this.textures[t].dispose();this.textures.length=0}}}const fM=2654435761,Gh=.47,dM=.35,Bi=192,cn=3,ir=Bi*cn;function pM(n,t){const e=new Float32Array(n*n);for(let i=0;i<e.length;i++)e[i]=t();return e}function mM(n,t,e,i){const s=e*t,r=i*t,a=Math.floor(s),o=Math.floor(r),l=s-a,c=r-o,h=l*l*(3-2*l),f=c*c*(3-2*c),u=(a%t+t)%t,d=(u+1)%t,_=(o%t+t)%t,M=(_+1)%t,m=n[_*t+u],p=n[_*t+d],v=n[M*t+u],E=n[M*t+d];return(m*(1-h)+p*h)*(1-f)+(v*(1-h)+E*h)*f}function yo(n,t,e){let i=0,s=0;for(let r=0;r<n.length;r++){const a=n[r];i+=mM(a.lat,a.n,t,e)*a.amp,s+=a.amp}return i/s}function To(n,t,e){const i=[];let s=1;for(let r=0;r<t.length;r++)i.push({lat:pM(t[r],n),n:t[r],amp:s}),s*=e;return i}function Vh(n){return bn(0,.08,n)*(1-bn(.92,1,n))}const gM=[{billows:11,spread:.72,lift:.4,size:.12,baseV:.8,edgeLo:.2,edgeHi:.52},{billows:6,spread:.42,lift:.58,size:.15,baseV:.84,edgeLo:.24,edgeHi:.56},{billows:13,spread:.82,lift:.26,size:.1,baseV:.72,edgeLo:.15,edgeHi:.58},{billows:8,spread:.56,lift:.5,size:.14,baseV:.86,edgeLo:.22,edgeHi:.5},{billows:5,spread:.32,lift:.34,size:.135,baseV:.7,edgeLo:.12,edgeHi:.62},{billows:10,spread:.66,lift:.56,size:.13,baseV:.86,edgeLo:.26,edgeHi:.54},{billows:7,spread:.78,lift:.22,size:.09,baseV:.64,edgeLo:.1,edgeHi:.6},{billows:14,spread:.68,lift:.44,size:.11,baseV:.8,edgeLo:.18,edgeHi:.46},{billows:9,spread:.48,lift:.62,size:.145,baseV:.88,edgeLo:.28,edgeHi:.58}];function _M(n){const t=document.createElement("canvas");t.width=ir,t.height=ir;const e=t.getContext("2d");if(e===null)throw new Error("Sky: 2D canvas context unavailable");const i=e.createImageData(ir,ir),s=i.data;for(let r=0;r<cn;r++)for(let a=0;a<cn;a++){const o=gM[r*cn+a],l=To(n,[3,6,13,27],.52),c=To(n,[3,7],.5),h=To(n,[3,7],.5),f=o.billows,u=Math.max(3,Math.round(f*.62)),d=new Float32Array(f),_=new Float32Array(f),M=new Float32Array(f),m=new Float32Array(f);for(let p=0;p<f;p++){const v=p<u,E=v?u:f-u,T=v?p:p-u,w=E>1?T/(E-1):.5,b=Math.sin(w*Math.PI),g=v?o.spread:o.spread*.58;d[p]=.5-g*.5+w*g+(n()-.5)*.09,_[p]=v?o.baseV-.1-b*o.lift*(.4+n()*.5)+(n()-.5)*.05:o.baseV-.12-o.lift*(.7+b*.45+n()*.3);const y=o.size*(v?.72+n()*.5+b*.7:.42+n()*.42+b*.4);M[p]=y*(1.05+n()*.5),m[p]=y*(.8+n()*.45)}for(let p=0;p<Bi;p++){const v=(p+.5)/Bi;for(let E=0;E<Bi;E++){const T=(E+.5)/Bi,w=T+(yo(c,T,v)-.5)*.22,b=v+(yo(h,T,v)-.5)*.17;let g=0;for(let V=0;V<f;V++){const O=(w-d[V])/M[V],tt=(b-_[V])/m[V],X=1-(O*O+tt*tt);X>g&&(g=X)}g=Zt(g,0,1);const y=1-bn(o.baseV,o.baseV+.14,v),I=g*(.32+1.22*yo(l,T,v))*y,A=bn(o.edgeLo,o.edgeHi,I),C=bn(o.edgeLo*.7,o.edgeHi,I),N=(A*.9+C*C*.1)*Vh(T)*Vh(v),U=a*Bi+E,B=((r*Bi+p)*ir+U)*4;s[B]=255,s[B+1]=255,s[B+2]=255,s[B+3]=Math.round(Zt(N,0,1)*255)}}}return e.putImageData(i,0,0),t}const vM=`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  // Pin to the far plane: never clipped, never in front of anything.
  gl_Position.z = gl_Position.w;
}
`,xM=`
#define FALLOFF ${dM.toFixed(3)}
varying vec3 vDir;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSunColor;

// A big smooth sky gradient bands badly in 8 bits, so the dome is dithered.
// dithering_fragment calls dithering(), declared by dithering_pars_fragment,
// which in turn needs rand() from common. A ShaderMaterial gets none of these
// chunks for free, so pull both in explicitly.
#include <common>
#include <dithering_pars_fragment>

void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -1.0, 1.0);

  // Deep blue zenith washing out to a pale blue haze band low on the horizon.
  float t = pow(clamp(h, 0.0, 1.0), FALLOFF);
  vec3 col = mix(uHorizon, uTop, t);

  // Below the horizon it settles into the haze the far city fades into.
  float below = clamp(-h * 7.0, 0.0, 1.0);
  col = mix(col, uHorizon * 0.92, below * 0.85);

  // Sun: tight disc, small warm halo, NARROW bloom. A broad pow(c, 5.0) term
  // here lifts and desaturates the whole upper sky - that is what used to turn
  // this dome grey.
  float c = clamp(dot(d, uSunDir), 0.0, 1.0);
  float disc = pow(c, 1400.0);
  float halo = pow(c, 110.0);
  float bloom = pow(c, 16.0);
  col += uSunColor * (bloom * 0.05 + halo * 0.22 + disc * 6.0);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
}
`,MM=`
#define TILE ${(1/cn).toFixed(6)}
attribute vec3 iOffset;
attribute vec2 iScale;
attribute vec2 iUvOff;
attribute float iDrift;
attribute float iAlpha;
uniform float uTime;
varying vec2 vUv;
varying vec2 vQuad;
varying float vAlpha;

void main() {
  // Each cloud drifts by slowly orbiting the camera about Y.
  float a = uTime * iDrift;
  float c = cos(a);
  float s = sin(a);
  vec3 o = vec3(iOffset.x * c - iOffset.z * s, iOffset.y, iOffset.x * s + iOffset.z * c);

  // Billboard in view space so the quad always faces the camera.
  vec4 mv = modelViewMatrix * vec4(o, 1.0);
  mv.xy += position.xy * iScale;
  gl_Position = projectionMatrix * mv;
  gl_Position.z = gl_Position.w;

  vQuad = uv;
  vUv = iUvOff + uv * TILE;
  vAlpha = iAlpha;
}
`,SM=`
uniform sampler2D uMap;
uniform vec3 uLit;
uniform vec3 uShade;
varying vec2 vUv;
varying vec2 vQuad;
varying float vAlpha;

void main() {
  float a = texture2D(uMap, vUv).a * vAlpha;
  if (a < 0.004) discard;
  // Sunlit billowy tops blowing out to white, cool blue-grey flat bases. The
  // cloud only occupies the upper ~4/5 of its quad, so the ramp starts there.
  float lit = smoothstep(0.1, 0.56, vQuad.y);
  vec3 col = mix(uShade, uLit, lit);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,Wh=[{count:14,radius:1500,elevMin:.03,elevMax:.24,widthMin:300,widthMax:780,heightScale:.58,alphaMin:.66,alphaMax:.94,driftMin:8e-4,driftMax:.0016},{count:11,radius:1150,elevMin:.2,elevMax:.58,widthMin:240,widthMax:620,heightScale:.64,alphaMin:.78,alphaMax:1,driftMin:.0012,driftMax:.0022},{count:8,radius:880,elevMin:.52,elevMax:1.2,widthMin:180,widthMax:480,heightScale:.7,alphaMin:.5,alphaMax:.82,driftMin:.0016,driftMax:.0028}];function EM(n,t){const e=new rp;e.setIndex([0,1,2,0,2,3]),e.setAttribute("position",new Me([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),e.setAttribute("uv",new Me([0,0,1,0,1,1,0,1],2));const i=n.count,s=new Float32Array(i*3),r=new Float32Array(i*2),a=new Float32Array(i*2),o=new Float32Array(i),l=new Float32Array(i);for(let c=0;c<i;c++){const h=(c+.15+t()*.7)/i*Math.PI*2,f=wt(n.elevMin,n.elevMax,t()),u=n.radius*wt(.86,1.14,t()),d=Math.cos(f);s[c*3]=Math.cos(h)*d*u,s[c*3+1]=Math.sin(f)*u,s[c*3+2]=Math.sin(h)*d*u;const _=wt(n.widthMin,n.widthMax,t());r[c*2]=_*(t()<.5?-1:1),r[c*2+1]=_*n.heightScale*wt(.66,1.4,t());const M=Math.min(cn*cn-1,Math.floor(t()*cn*cn)),m=M%cn,p=M/cn|0;a[c*2]=m/cn,a[c*2+1]=(cn-1-p)/cn,o[c]=wt(n.driftMin,n.driftMax,t())*(t()<.25?-1:1),l[c]=wt(n.alphaMin,n.alphaMax,t())}return e.setAttribute("iOffset",new ki(s,3)),e.setAttribute("iScale",new ki(r,2)),e.setAttribute("iUvOff",new ki(a,2)),e.setAttribute("iDrift",new ki(o,1)),e.setAttribute("iAlpha",new ki(l,1)),e.instanceCount=i,e.boundingSphere=new Ji(new H(0,0,0),n.radius*2),e}function Xh(n){n.matrixAutoUpdate=!1,n.matrixWorldAutoUpdate=!1,n.frustumCulled=!1,n.onBeforeRender=(t,e,i)=>{const s=i.matrixWorld.elements;n.matrixWorld.makeTranslation(s[12],s[13],s[14])}}function yM(n,t){const e=Ls(fM),i=new fn;i.name="sky";const s=new H(Ss[0],Ss[1],Ss[2]).normalize(),r=new $l(10,48,32),a=new nn({uniforms:{uTop:{value:new Lt(lx).multiplyScalar(Gh)},uHorizon:{value:new Lt(cx).multiplyScalar(Gh)},uSunDir:{value:s},uSunColor:{value:new Lt(1,.95,.86)}},vertexShader:vM,fragmentShader:xM,side:rn,depthWrite:!1,depthTest:!1,fog:!1,dithering:!0});a.name="rf-sky-dome";const o=new Je(r,a);o.name="sky-dome",o.renderOrder=-1e3,Xh(o);const l=new Tl(_M(e));l.wrapS=Dn,l.wrapT=Dn,l.minFilter=Oe,l.magFilter=Oe,l.generateMipmaps=!1,l.colorSpace=$e,l.anisotropy=1,l.needsUpdate=!0;const c=new nn({uniforms:{uMap:{value:l},uTime:{value:0},uLit:{value:new Lt(.86,.86,.84)},uShade:{value:new Lt(.2,.3,.46)}},vertexShader:MM,fragmentShader:SM,transparent:!0,depthWrite:!1,depthTest:!0,side:qn,fog:!1});c.name="rf-sky-clouds";const h=[],f=[];for(let E=0;E<Wh.length;E++){const T=EM(Wh[E],e),w=new Je(T,c);w.name=`sky-clouds-${E}`,w.renderOrder=-900+E,Xh(w),h.push(T),f.push(w)}const u=new Wu;u.add(o);for(let E=0;E<f.length;E++)u.add(f[E]);const d=new Ia(256,{type:an,generateMipmaps:!1,minFilter:Oe,magFilter:Oe});new Ta(1,1e3,d).update(n,u);const M=new _r(n),m=M.fromCubemap(d.texture);M.dispose(),d.dispose(),u.clear(),i.add(o);for(let E=0;E<f.length;E++)i.add(f[E]);t.add(i);let p=0,v=!1;return{group:i,envMap:m.texture,update(E){v||(p+=E,c.uniforms.uTime.value=p)},dispose(){if(!v){v=!0,i.removeFromParent(),i.clear(),r.dispose(),a.dispose();for(let E=0;E<h.length;E++)h[E].dispose();c.dispose(),l.dispose(),m.dispose()}}}}const sr=40,Vn=1400,na=560,TM=156,bM=7,AM=5,wM=3,qh=1/32;function Yh(n,t){const e=[],i=[],s=[],r=[],a=[],o=(c,h,f,u,d,_,M,m,p,v,E,T,w)=>{const b=e.length/3,g=[[0,0],[1,0],[1,1],[0,1]];for(let y=0;y<4;y++){const[I,A]=g[y];e.push(c+u*I+M*A,h+d*I+m*A,f+_*I+p*A),i.push(v,E,T),s.push(w?qh:I*n,w?qh:A*t),r.push(1,1,1)}a.push(b,b+1,b+2,b,b+2,b+3)};o(.5,-1,.5,0,0,-1,0,1,0,1,0,0,!1),o(-.5,-1,-.5,0,0,1,0,1,0,-1,0,0,!1),o(-.5,-1,.5,1,0,0,0,1,0,0,0,1,!1),o(.5,-1,-.5,-1,0,0,0,1,0,0,0,-1,!1),o(-.5,0,.5,1,0,0,0,0,-1,0,1,0,!0),o(-.5,-1,-.5,1,0,0,0,0,1,0,-1,0,!0);const l=new mn;return l.setAttribute("position",new Me(e,3)),l.setAttribute("normal",new Me(i,3)),l.setAttribute("uv",new Me(s,2)),l.setAttribute("color",new Me(r,3)),l.setIndex(a),l}function Kh(n,t,e,i,s,r,a,o,l,c,h,f){for(let u=0;u<24;u++){const d=n(),_=Math.sqrt(wt(s*s,r*r,d)),M=n()*Math.PI*2,m=c+Math.cos(M)*_,p=h+Math.sin(M)*_;if(m+a>l.minX&&m-a<l.maxX&&p+o>l.minZ&&p-o<l.maxZ)continue;let v=!1;const E=Math.floor(m/i),T=Math.floor(p/i);for(let y=-1;y<=1&&!v;y++)for(let I=-1;I<=1&&!v;I++){const A=e.get((E+y)*73856093^(T+I)*19349663);if(A)for(let C=0;C<A.length;C++){const N=A[C];if(Math.abs(N.x-m)<N.halfW+a+3&&Math.abs(N.z-p)<N.halfD+o+3){v=!0;break}}}if(v)continue;const w={x:m,z:p,halfW:a,halfD:o,top:0};t.push(w);const b=E*73856093^T*19349663;let g=e.get(b);return g||(g=[],e.set(b,g)),g.push(w),f.x=m,f.z=p,w}return null}function RM(n,t){const e=new fn;e.name="city-backdrop";const i=Ls(1592594996),s=(n.min[0]+n.max[0])*.5,r=(n.min[2]+n.max[2])*.5,a=(n.max[0]-n.min[0])*.5,o=(n.max[2]-n.min[2])*.5,l=Math.hypot(a,o)+sr,c=n.max[1],h={minX:n.min[0]-sr,maxX:n.max[0]+sr,minZ:n.min[2]-sr,maxZ:n.max[2]+sr},f=[],u=new Map,d=60,_={x:0,z:0},M=Yh(bM,TM),m=Yh(wM,AM),p=new se,v=new Ti,E=new H,T=new H,w=new Lt,b=new H(0,1,0);function g(A,C,N,U,P,B){const V=new Kd(C,N,U);V.name=A,V.castShadow=!1,V.receiveShadow=!1,V.frustumCulled=!0;let O=0;for(let tt=0;tt<U;tt++){const X=tt/Math.max(1,U-1);w.setRGB(1,1,1),B(tt,X)&&(v.setFromAxisAngle(b,i()*Math.PI*2),p.compose(E,v,T),V.setMatrixAt(O,p),P&&V.setColorAt(O,w),O++)}return O===0?(V.dispose(),null):(V.count=O,V.instanceMatrix.needsUpdate=!0,V.instanceColor!==null&&(V.instanceColor.needsUpdate=!0),V.boundingSphere=new Ji(new H(s,c-na*.5,r),Vn*1.6),V.boundingBox=new bi(new H(s-Vn*1.2,c-na*1.2,r-Vn*1.2),new H(s+Vn*1.2,c+260,r+Vn*1.2)),e.add(V),V)}function y(A,C){const N=Zt((A-l)/(Vn-l),0,1),U=wt(-26,34,N),P=wt(16,150,N);return c+U+C*P}g("city-white",M,t.cityWhite,430,!0,()=>{const A=16+i()*44,C=16+i()*44,N=Kh(i,f,u,d,l,Vn,A/2,C/2,h,s,r,_);if(N===null)return!1;const U=Math.hypot(_.x-s,_.z-r),P=Math.pow(i(),2.1),B=y(U,P);N.top=B,E.set(_.x,B,_.z),T.set(A,na,C);const V=i()<.16?wt(.66,.86,i()):wt(.84,1.08,i());return w.setRGB(V*.985,V*.995,V*1.02),!0}),g("city-glass",M,t.cityGlass,400,!0,()=>{const A=20+i()*34,C=20+i()*34,N=l+(Vn-l)*.1,U=Kh(i,f,u,d,N,Vn,A/2,C/2,h,s,r,_);if(U===null)return!1;const P=Math.hypot(_.x-s,_.z-r),B=.35+Math.pow(i(),1.3)*.65,V=y(P,B);U.top=V,E.set(_.x,V,_.z),T.set(A,na,C);const O=wt(.72,1.28,i()*i()+i()*.35),tt=wt(.78,1,i());return w.setRGB(O*tt*.9,O*wt(.92,1,i()),O*1.06),!0});const I=Math.min(280,f.length);return g("city-caps",m,t.cityWhite,I,!0,()=>{const A=f[Math.floor(i()*f.length)];if(!A)return!1;const C=A.halfW*(.3+i()*.5)*2,N=A.halfD*(.3+i()*.5)*2,U=6+i()*26;E.set(A.x+(i()-.5)*A.halfW*.5,A.top+U,A.z+(i()-.5)*A.halfD*.5),T.set(C,U,N);const P=wt(.86,1.06,i());return w.setRGB(P*.99,P,P*1.01),!0}),g("city-accent",m,t.cityAccent,190,!1,()=>{const A=f[Math.floor(i()*f.length)];if(!A||Math.hypot(A.x-s,A.z-r)>Vn*.6)return!1;const N=i()<.5,U=N?A.halfW*1.9:1.2,P=N?1.2:A.halfD*1.9,B=3+i()*7;return E.set(A.x+(N?0:(i()<.5?-1:1)*A.halfW),A.top-3-i()*26,A.z+(N?(i()<.5?-1:1)*A.halfD:0)),T.set(U,B,P),!0}),g("city-masts",m,t.cityAccent,90,!1,()=>{const A=f[Math.floor(i()*f.length)];if(!A)return!1;const C=14+i()*46;return E.set(A.x,A.top+C,A.z),T.set(.9,C,.9),!0}),{group:e,dispose(){e.traverse(A=>{const C=A;C.isInstancedMesh&&C.dispose()}),M.dispose(),m.dispose(),e.clear()}}}const Zh=jl;function bo(n,t,e,i,s){const r=Math.abs(t[0])*.5;if(e<n[0]-r||e>n[0]+r)return!1;const a=Math.abs(t[2])*.5;if(s<n[2]-a||s>n[2]+a)return!1;const o=Math.abs(t[1])*.5,l=n[1]-o-Zh,c=n[1]+o+Zh;return i<=c&&i+Bn>=l}class CM{def;activeIndex;spentHints;currentHint;constructor(t){this.def=t,this.activeIndex=0,this.spentHints=new Array(t.hints.length).fill(!1),this.currentHint=-1}get active(){return this.activeIndex}get total(){return this.def.checkpoints.length}update(t,e,i){const s=this.def.checkpoints;for(let r=s.length-1;r>this.activeIndex;r--){const a=s[r];if(bo(a.trigger,a.triggerSize,t,e,i))return this.activeIndex=r,a}return null}atFinish(t,e,i){const s=this.def.finish;return bo(s.trigger,s.triggerSize,t,e,i)}hintAt(t,e,i){const s=this.def.hints;for(let r=0;r<s.length;r++){const a=s[r];if(!(a.once!==!1&&this.spentHints[r])&&bo(a.pos,a.size,t,e,i))return this.currentHint!==r&&(this.retireCurrentHint(),this.currentHint=r),a}return this.retireCurrentHint(),null}spawn(){const t=this.def.checkpoints;if(t.length===0)return{x:0,y:0,z:0,yaw:0};const e=this.activeIndex<0?0:this.activeIndex>t.length-1?t.length-1:this.activeIndex,i=t[e];return{x:i.spawn[0],y:i.spawn[1],z:i.spawn[2],yaw:i.yaw}}reset(){this.activeIndex=0,this.spentHints.fill(!1),this.currentHint=-1}retireCurrentHint(){const t=this.currentHint;t<0||(this.currentHint=-1,this.def.hints[t].once!==!1&&(this.spentHints[t]=!0))}}const PM=.3,$h=.35,LM={x:0,y:0,z:0,grounded:!1,ceiling:!1,wall:!1,groundId:-1};function IM(){return{x:0,y:0,z:0,vx:0,vy:0,vz:0,grounded:!1,groundId:-1,colliderHeight:Bn,airTime:0,coyote:0,lastLandImpact:0,distanceTravelled:0}}function Tf(n,t,e,i,s,r){if(i<=0)return;const a=n.vx*t+n.vz*e,o=i-a;if(o<=0)return;let l=s*r*i;l>o&&(l=o),n.vx+=l*t,n.vz+=l*e}function DM(n,t,e,i,s,r){const a=i>ph?ph:i;if(a<=0)return;const o=n.vx*t+n.vz*e,l=a-o;if(l<=0)return;let c=s*r*a;c>l&&(c=l),n.vx+=c*t,n.vz+=c*e}function va(n,t,e){const i=ze(n.vx,n.vz);if(i<=$h){n.vx=0,n.vz=0;return}const s=t*Zt(i/Xi,PM,1)*e;let r=i-s;r<$h&&(r=0);const a=r/i;n.vx*=a,n.vz*=a}function nc(n,t,e){n.vy-=vv*t*e,n.vy<-55&&(n.vy=-55)}function NM(n,t,e,i,s){const r=n.x,a=n.z,o=n.grounded,l=n.vy,c=n.vx*s,h=n.vy*s,f=n.vz*s,u=o?i:0,d=t.move(r,n.y,a,c,h,f,e,n.colliderHeight,u,o,LM);if(n.x=d.x,n.y=d.y,n.z=d.z,n.groundId=d.groundId,d.wall){const _=n.x-r,M=n.z-a,m=ze(_,M),p=ze(c,f);if(m<p-1e-6)if(m>1e-6){const v=1/m,E=_*v,T=M*v,w=n.vx*E+n.vz*T;w>0?(n.vx=E*w,n.vz=T*w):(n.vx=0,n.vz=0)}else n.vx=0,n.vz=0}d.ceiling&&n.vy>0&&(n.vy=0),d.grounded?(n.vy<0&&(n.vy=0),o||(n.lastLandImpact=l<0?-l:0),n.airTime=0,n.coyote=Ev,n.distanceTravelled+=ze(n.x-r,n.z-a)):(n.airTime+=s,n.coyote>0&&(n.coyote-=s,n.coyote<0&&(n.coyote=0))),n.grounded=d.grounded}const Jh=mf,Ra=.06,UM=.25,FM=1.8,Qh=.6,OM=8,BM=.25,kM=.1,zM={nx:0,nz:0,distance:0,id:-1},HM={nx:0,nz:0,distance:0,id:-1},GM={nx:0,nz:0,distance:0,id:-1},bf={topY:0,nearDist:0,farDist:0,vault:!1,id:-1},dn={x:0,z:0},ni={x:0,z:0,len:0};function jh(){return{mode:"none",slideTime:0,slideCooldown:0,wallrunTime:0,wallSide:0,wallNormalX:0,wallNormalZ:0,wallId:-1,lastWallId:-1,lastWallTime:0,wallCoyote:0,vaultBuffer:0,slideBuffer:0,actionProgress:0,actionDuration:Gi,fromX:0,fromY:0,fromZ:0,toX:0,toY:0,toZ:0,arc:0,exitSpeed:0}}function VM(n,t,e,i,s,r,a){qM(n,t,r);const o=-Math.sin(s),l=-Math.cos(s);switch(n.mode){case"vault":case"mantle":return Ao(n,t,s,r),!0;case"slide":return KM(n,t,e,i,o,l,r,a),!1;case"wallrun":return $M(n,t,e,i,o,l,r,a),!1}return n.wallCoyote>0&&i.jumpPressed&&!t.grounded?(Af(n,t,o,l,a),!1):(i.slidePressed&&(n.slideBuffer=Jh),n.slideBuffer>0&&YM(n,t,a)?(n.slideBuffer=0,!1):(i.interactPressed&&(n.vaultBuffer=Jh),(n.vaultBuffer>0||i.interact)&&(JM(n,t,e,o,l,a)||wf(n,t,e,o,l,a))?(n.vaultBuffer=0,Ao(n,t,s,r),!0):!1))}function WM(n,t,e,i,s,r,a){if(n.mode!=="none"||t.grounded)return;const o=-Math.sin(s),l=-Math.cos(s);ZM(n,t,e,i,o,l,a)||i.forward&&t.vy<=Zv&&wf(n,t,e,o,l,a)}function XM(n){return n.mode==="slide"?ba:Bn}function qM(n,t,e){n.slideCooldown>0&&(n.slideCooldown-=e,n.slideCooldown<0&&(n.slideCooldown=0)),n.wallCoyote>0&&(n.wallCoyote-=e,n.wallCoyote<0&&(n.wallCoyote=0)),n.vaultBuffer>0&&(n.vaultBuffer-=e,n.vaultBuffer<0&&(n.vaultBuffer=0)),n.slideBuffer>0&&(n.slideBuffer-=e,n.slideBuffer<0&&(n.slideBuffer=0)),t.grounded&&(n.wallCoyote=0,n.wallSide=0),n.lastWallId>=0&&(t.grounded?(n.lastWallId=-1,n.lastWallTime=0):n.lastWallTime+=e)}function YM(n,t,e){if(!t.grounded||n.slideCooldown>0)return!1;const i=ze(t.vx,t.vz);if(i<yv)return!1;const r=Zt(i*Tv,bv,Av)/i;return t.vx*=r,t.vz*=r,n.mode="slide",n.slideTime=0,e.push({type:"slideStart"}),!0}function KM(n,t,e,i,s,r,a,o){n.slideTime+=a;const l=ze(t.vx,t.vz);if(i.jumpPressed&&(t.grounded||t.coyote>0)){tu(n,o),t.vy=Ua,t.grounded=!1,t.coyote=0,o.push({type:"jump"});return}if((!t.grounded&&t.coyote<=0||!i.slide||n.slideTime>ga||l<Rv)&&QM(e,t)){tu(n,o);return}jM(i,s,r),ni.len>0&&Tf(t,ni.x,ni.z,Math.max(l,Rs),pf*Cv,a),t.grounded&&va(t,wv,a),nc(t,1,a)}function tu(n,t){n.mode="none",n.slideTime=0,n.slideCooldown=Pv,t.push({type:"slideEnd"})}function ZM(n,t,e,i,s,r,a){if(!i.forward||ze(t.vx,t.vz)<Lv)return!1;const l=-r,c=s,h=e.probeWall(t.x,t.y,t.z,en,t.colliderHeight,l,c,Al,zM),f=e.probeWall(t.x,t.y,t.z,en,t.colliderHeight,-l,-c,Al,HM);let u=1,d=h;if(f!==null&&(h===null||f.distance<h.distance)&&(u=-1,d=f),d===null||Math.abs(s*d.nx+r*d.nz)>Iv||d.id===n.lastWallId&&n.lastWallTime<Bv)return!1;n.mode="wallrun",n.wallrunTime=0,n.wallSide=u,n.wallNormalX=d.nx,n.wallNormalZ=d.nz,n.wallId=d.id,n.wallCoyote=0,t.vy>=0&&t.vy<gh&&(t.vy=gh),ic(n,t,s,r);const _=Math.max(t.vx*dn.x+t.vz*dn.z,0);return t.vx=dn.x*_,t.vz=dn.z*_,a.push({type:"wallrunStart",side:u}),!0}function $M(n,t,e,i,s,r,a,o){if(n.wallrunTime+=a,i.jumpPressed){Af(n,t,s,r,o);return}if(t.grounded||!i.forward||n.wallrunTime>vr||n.wallSide===0){eu(n,o);return}const l=e.probeWall(t.x,t.y,t.z,en,t.colliderHeight,-n.wallNormalX,-n.wallNormalZ,Al*FM,GM);if(l===null){eu(n,o);return}n.wallNormalX=l.nx,n.wallNormalZ=l.nz,n.wallId=l.id,ic(n,t,s,r);const c=Math.max(t.vx*dn.x+t.vz*dn.z,0),h=vi(c,Uv,OM,a);t.vx=dn.x*h-n.wallNormalX*Qh,t.vz=dn.z*h-n.wallNormalZ*Qh;const f=Zt(n.wallrunTime/vr,0,1);nc(t,wt(Dv,Nv,f),a),t.vy>_h&&(t.vy=_h),t.vy<-6&&(t.vy=-6)}function eu(n,t){n.mode="none",n.wallrunTime=0,n.wallSide=0,n.lastWallId=n.wallId,n.lastWallTime=0,n.wallCoyote=kv,t.push({type:"wallrunEnd"})}function Af(n,t,e,i,s){ic(n,t,e,i);const r=Math.max(t.vx*dn.x+t.vz*dn.z,0);t.vx=dn.x*r*vh+n.wallNormalX*xh,t.vz=dn.z*r*vh+n.wallNormalZ*xh,t.vy=Ov,t.grounded=!1,t.coyote=0;const a=n.mode==="wallrun";n.mode="none",n.wallrunTime=0,n.wallSide=0,n.lastWallId=n.wallId,n.lastWallTime=0,n.wallCoyote=0,a&&s.push({type:"wallrunEnd"}),s.push({type:"walljump"})}function ic(n,t,e,i){let s=-n.wallNormalZ,r=n.wallNormalX,a=s*t.vx+r*t.vz;Math.abs(a)<.25&&(a=s*e+r*i),a<0&&(s=-s,r=-r),dn.x=s,dn.z=r}function JM(n,t,e,i,s,r){if(!t.grounded&&t.airTime>UM||t.vx*i+t.vz*s<Vv)return!1;const a=e.probeLedge(t.x,t.y,t.z,en,i,s,Gv,zv,Hv,ba,bf);if(a===null)return!1;let o=a.farDist+en+Mh;const l=a.farDist+en+Mh+1.2;let c=t.x+i*o,h=t.z+s*o,f=e.groundBelow(c,a.topY+.05,h,en,Bn);for(;f.id===a.id&&o<l;)o+=en*.75,c=t.x+i*o,h=t.z+s*o,f=e.groundBelow(c,a.topY+.05,h,en,Bn);if(f.id===a.id)return!1;const u=f.y>-1/0?f.y:a.topY;if(!Cf(e,c,u,h))return!1;const d=a.topY-Math.max(t.y,u),_=ze(t.vx,t.vz);return Rf(n,t,"vault",c,u,h,Gi,Math.max(.12,d*.9+.12),_*Wv),r.push({type:"vault"}),!0}function wf(n,t,e,i,s,r){const a=e.probeLedge(t.x,t.y,t.z,en,i,s,Yv,Xv,qv,Bn,bf);if(a===null)return!1;const o=a.nearDist+en+BM,l=t.x+i*o,c=t.z+s*o;return Cf(e,l,a.topY,c)?(Rf(n,t,"mantle",l,a.topY,c,Vi,kM,Kv),r.push({type:"mantle"}),!0):!1}function Rf(n,t,e,i,s,r,a,o,l){n.mode=e,n.fromX=t.x,n.fromY=t.y,n.fromZ=t.z,n.toX=i,n.toY=s,n.toZ=r,n.actionProgress=0,n.actionDuration=a,n.arc=o,n.exitSpeed=l,n.slideTime=0,n.wallrunTime=0,n.wallSide=0,n.wallCoyote=0}function Ao(n,t,e,i){if(n.actionProgress+=i/n.actionDuration,n.actionProgress>=1){t.x=n.toX,t.y=n.toY,t.z=n.toZ,t.vx=-Math.sin(e)*n.exitSpeed,t.vz=-Math.cos(e)*n.exitSpeed,t.vy=0,n.mode="none",n.actionProgress=0;return}const s=t.x,r=t.y,a=t.z,o=n.actionProgress,l=bn(0,1,o);t.x=wt(n.fromX,n.toX,l),t.z=wt(n.fromZ,n.toZ,l);const c=n.toY>=n.fromY?Math.sin(o*Math.PI*.5):l;t.y=wt(n.fromY,n.toY,c)+n.arc*4*o*(1-o);const h=1/i;t.vx=(t.x-s)*h,t.vy=(t.y-r)*h,t.vz=(t.z-a)*h,t.grounded=!1,t.airTime=0,t.coyote>0&&(t.coyote-=i,t.coyote<0&&(t.coyote=0))}function QM(n,t){return!n.overlaps(t.x,t.y+Ra,t.z,en,Bn-Ra)}function Cf(n,t,e,i){return!n.overlaps(t,e+Ra,i,en,Bn-Ra)}function jM(n,t,e){const i=(n.forward?1:0)-(n.back?1:0),s=(n.right?1:0)-(n.left?1:0);if(i===0&&s===0){ni.x=0,ni.z=0,ni.len=0;return}const r=t*i-e*s,a=e*i+t*s,o=ze(r,a);ni.x=r/o,ni.z=a/o,ni.len=o}const nu=2.1,tS=.8,eS=.5,nS=Ua*.75,iu=.06,Ke={x:0,z:0,len:0};function Cl(){return{x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,state:"air",grounded:!1,speed:0,eyeHeight:hr,colliderHeight:Bn,sprinting:!1,wallSide:0,wallrunTime:0,slideTime:0,actionProgress:0,distanceTravelled:0,stridePhase:0,lastLandImpact:0,airTime:0}}class iS{snapshot;events;world;physics;parkour;previous;yaw;pitch;eyeHeight;sprinting;jumpBuffer;jumpCooldown;jumpCutArmed;landingTimer;footstepDistance;stridePhase;constructor(t){this.world=t,this.physics=IM(),this.parkour=jh(),this.snapshot=Cl(),this.previous=Cl(),this.events=[],this.yaw=0,this.pitch=0,this.eyeHeight=hr,this.sprinting=!1,this.jumpBuffer=0,this.jumpCooldown=0,this.jumpCutArmed=!1,this.landingTimer=0,this.footstepDistance=0,this.stridePhase=0,this.writeSnapshot(),Ro(this.snapshot,this.previous)}setWorld(t){this.world=t}respawn(t,e,i,s){const r=this.physics;r.x=t,r.y=e,r.z=i,r.vx=0,r.vy=0,r.vz=0,r.grounded=!1,r.groundId=-1,r.colliderHeight=Bn,r.airTime=0,r.coyote=0,r.lastLandImpact=0,r.distanceTravelled=0,this.parkour=jh(),this.yaw=wo(s),this.pitch=0,this.eyeHeight=hr,this.sprinting=!1,this.jumpBuffer=0,this.jumpCooldown=0,this.jumpCutArmed=!1,this.landingTimer=0,this.footstepDistance=0,this.stridePhase=0,this.writeSnapshot(),Ro(this.snapshot,this.previous),this.events.push({type:"respawn"})}applyLook(t,e,i){const s=gf*i;this.yaw=wo(this.yaw-t*s),this.pitch=Zt(this.pitch-e*s,-Si,Si)}setLook(t,e){this.yaw=wo(t),this.pitch=Zt(e,-Si,Si)}step(t,e){const i=this.physics,s=this.parkour;Ro(this.snapshot,this.previous);const r=s.mode,a=i.distanceTravelled,o=this.events.length;this.resolveStance(e),this.jumpCooldown>0&&(this.jumpCooldown-=e,this.jumpCooldown<0&&(this.jumpCooldown=0)),this.landingTimer>0&&(this.landingTimer-=e,this.landingTimer<0&&(this.landingTimer=0)),t.jumpPressed?this.jumpBuffer=mf:this.jumpBuffer>0&&(this.jumpBuffer-=e,this.jumpBuffer<0&&(this.jumpBuffer=0)),this.sprinting=t.sprint&&(t.forward||t.back||t.left||t.right);const l=VM(s,i,this.world,t,this.yaw,e,this.events);for(let c=o;c<this.events.length;c++){const h=this.events[c].type;(h==="jump"||h==="walljump")&&(this.jumpBuffer=0,this.jumpCooldown=mh,this.jumpCutArmed=!0)}if(!l){const c=i.grounded;if(s.mode==="none"&&(this.locomote(t,e),this.applyJump(t)),NM(i,this.world,en,jl,e),!c&&i.grounded){this.jumpCutArmed=!1;const h=i.lastLandImpact;!(r==="vault"||r==="mantle")&&h>=eS&&(this.events.push({type:"land",impactSpeed:h}),h>=nS&&(this.landingTimer=_v))}}WM(s,i,this.world,t,this.yaw,e,this.events),this.updateFootsteps(a),this.writeSnapshot()}getInterpolated(t,e){const i=Zt(t,0,1),s=this.previous,r=this.snapshot;return e.x=wt(s.x,r.x,i),e.y=wt(s.y,r.y,i),e.z=wt(s.z,r.z,i),e.vx=wt(s.vx,r.vx,i),e.vy=wt(s.vy,r.vy,i),e.vz=wt(s.vz,r.vz,i),e.yaw=s.yaw+Fa(s.yaw,r.yaw)*i,e.pitch=wt(s.pitch,r.pitch,i),e.speed=wt(s.speed,r.speed,i),e.eyeHeight=wt(s.eyeHeight,r.eyeHeight,i),e.colliderHeight=wt(s.colliderHeight,r.colliderHeight,i),e.wallrunTime=wt(s.wallrunTime,r.wallrunTime,i),e.slideTime=wt(s.slideTime,r.slideTime,i),e.actionProgress=wt(s.actionProgress,r.actionProgress,i),e.distanceTravelled=wt(s.distanceTravelled,r.distanceTravelled,i),e.stridePhase=wt(s.stridePhase,r.stridePhase,i),e.airTime=wt(s.airTime,r.airTime,i),e.state=r.state,e.grounded=r.grounded,e.sprinting=r.sprinting,e.wallSide=r.wallSide,e.lastLandImpact=r.lastLandImpact,e}resolveStance(t){const e=this.physics,i=XM(this.parkour);if(e.colliderHeight!==i){const r=pv*t;if(i>e.colliderHeight){const a=Math.min(i,e.colliderHeight+r);this.world.overlaps(e.x,e.y+iu,e.z,en,a-iu)||(e.colliderHeight=a)}else e.colliderHeight=Math.max(i,e.colliderHeight-r)}const s=Zt((e.colliderHeight-ba)/(Bn-ba),0,1);this.eyeHeight=wt(dv,hr,s)}locomote(t,e){const i=this.physics,s=-Math.sin(this.yaw),r=-Math.cos(this.yaw);sS(t,s,r);const a=this.sprinting?Xi:Rs,o=Ke.len>0?Ke.x*s+Ke.z*r:1,l=a*wt(mv,1,Zt(o,0,1));if(i.grounded){if(Ke.len>0){const c=ze(i.vx,i.vz);Tf(i,Ke.x,Ke.z,l,pf,e);const h=c>l?c:l,f=ze(i.vx,i.vz);if(f>h){const u=h/f;i.vx*=u,i.vz*=u}}if(this.landingTimer>0)va(i,gv,e);else if(Ke.len===0)va(i,dh,e);else if(ze(i.vx,i.vz)>l){va(i,dh,e);const c=ze(i.vx,i.vz);if(c>1e-6&&c<l){const h=l/c;i.vx*=h,i.vz*=h}}}else{Ke.len>0&&DM(i,Ke.x,Ke.z,l,xv,e);const c=ze(i.vx,i.vz);if(c>1e-6){const h=Math.max(0,c-Mv*e)/c;i.vx*=h,i.vz*=h}}nc(i,1,e)}applyJump(t){const e=this.physics;if((e.grounded||e.coyote>0)&&this.jumpCooldown<=0&&this.jumpBuffer>0){e.vy=Ua,e.grounded=!1,e.coyote=0,this.jumpBuffer=0,this.jumpCooldown=mh,this.jumpCutArmed=!0,this.events.push({type:"jump"});return}this.jumpCutArmed&&!t.jump&&e.vy>0&&(e.vy*=Sv,this.jumpCutArmed=!1)}updateFootsteps(t){const e=this.physics,i=e.distanceTravelled-t;if(i<=0||!e.grounded||this.parkour.mode!=="none")return;this.footstepDistance+=i;const s=this.sprinting?nu*tS:nu;for(this.stridePhase+=i/s*Math.PI;this.footstepDistance>=s;)this.footstepDistance-=s,this.events.push({type:"footstep",sprinting:this.sprinting})}writeSnapshot(){const t=this.physics,e=this.parkour,i=this.snapshot;i.x=t.x,i.y=t.y,i.z=t.z,i.vx=t.vx,i.vy=t.vy,i.vz=t.vz,i.yaw=this.yaw,i.pitch=this.pitch,i.state=e.mode==="none"?t.grounded?"ground":"air":e.mode,i.grounded=t.grounded,i.speed=ze(t.vx,t.vz),i.eyeHeight=this.eyeHeight,i.colliderHeight=t.colliderHeight,i.sprinting=this.sprinting,i.wallSide=e.wallSide,i.wallrunTime=e.wallrunTime,i.slideTime=e.slideTime,i.actionProgress=e.mode==="vault"||e.mode==="mantle"?e.actionProgress:0,i.distanceTravelled=t.distanceTravelled,i.stridePhase=this.stridePhase,i.lastLandImpact=t.lastLandImpact,i.airTime=t.airTime}}function sS(n,t,e){const i=(n.forward?1:0)-(n.back?1:0),s=(n.right?1:0)-(n.left?1:0);if(i===0&&s===0){Ke.x=0,Ke.z=0,Ke.len=0;return}const r=t*i-e*s,a=e*i+t*s,o=ze(r,a);Ke.x=r/o,Ke.z=a/o,Ke.len=o}function wo(n){return Fa(0,n)}function Ro(n,t){t.x=n.x,t.y=n.y,t.z=n.z,t.vx=n.vx,t.vy=n.vy,t.vz=n.vz,t.yaw=n.yaw,t.pitch=n.pitch,t.state=n.state,t.grounded=n.grounded,t.speed=n.speed,t.eyeHeight=n.eyeHeight,t.colliderHeight=n.colliderHeight,t.sprinting=n.sprinting,t.wallSide=n.wallSide,t.wallrunTime=n.wallrunTime,t.slideTime=n.slideTime,t.actionProgress=n.actionProgress,t.distanceTravelled=n.distanceTravelled,t.stridePhase=n.stridePhase,t.lastLandImpact=n.lastLandImpact,t.airTime=n.airTime}const rS=Math.PI*2,su=.18,aS=9,oS=7.5,lS=.12,cS=.085,hS=.045,uS=.055,fS=.11,dS=.07,pS=.06,mS=7,ia=.2,gS=.032,_S=.022,vS=14,xS=1e-4,ru=.01,MS=1/120,SS=16,ES=.1;class yS{camera;euler;motionScale;fov;bobEnvelope;strafeRoll;wallRollT;wallRollSign;dip;dipVel;flickRoll;vaultTime;mantleTime;jumpTime;stepOffset;lastFeetY;lastGrounded;lastState;trackersSeeded;constructor(t){this.camera=t,this.euler=new oi(0,0,0,"YXZ"),this.motionScale=1,this.fov=Vs,this.bobEnvelope=0,this.strafeRoll=0,this.wallRollT=0,this.wallRollSign=0,this.dip=0,this.dipVel=0,this.flickRoll=0,this.vaultTime=Gi,this.mantleTime=Vi,this.jumpTime=ia,this.stepOffset=0,this.lastFeetY=0,this.lastGrounded=!1,this.lastState="air",this.trackersSeeded=!1,this.camera.fov=Vs,this.camera.updateProjectionMatrix()}setMotionScale(t){this.motionScale=Zt(t,0,1)}update(t,e){const i=Zt(e,0,ES),s=this.motionScale,r=bn(Rs,Xi,t.speed);let a=Vs+$v*r*s;t.state==="slide"&&(a+=Jv*s),this.fov=vi(this.fov,a,Qv,i),Math.abs(this.fov-a)<ru*.5&&(this.fov=a),Math.abs(this.camera.fov-this.fov)>ru&&(this.camera.fov=this.fov,this.camera.updateProjectionMatrix());const o=Math.cos(t.yaw),l=-Math.sin(t.yaw),c=t.grounded&&t.state==="ground"?Zt(t.speed/Xi,0,1):0;this.bobEnvelope=vi(this.bobEnvelope,c,aS,i);const h=t.stridePhase,f=Math.sin(h)*tx*this.bobEnvelope,u=-Math.cos(h*2)*jv*this.bobEnvelope,d=t.vx*o+t.vz*l,_=-Zt(d/Xi,-1,1)*ex;this.strafeRoll=vi(this.strafeRoll,_,oS,i),t.state==="wallrun"&&t.wallSide!==0?(this.wallRollSign=-t.wallSide,this.wallRollT=Math.min(1,this.wallRollT+i/su)):this.wallRollT=Math.max(0,this.wallRollT-i/su);const M=bn(0,1,this.wallRollT)*this.wallRollSign*Fv;this.integrateDip(i),this.flickRoll=vi(this.flickRoll,0,mS,i),this.vaultTime=Math.min(Gi,this.vaultTime+i),this.mantleTime=Math.min(Vi,this.mantleTime+i),this.jumpTime=Math.min(ia,this.jumpTime+i);const m=this.vaultTime/Gi,p=this.mantleTime/Vi,v=this.jumpTime/ia,E=Math.sin(Math.PI*m),T=Math.sin(Math.PI*p),w=-Math.sin(rS*m)*cS,b=E*hS,g=-E*uS,y=T*fS,I=T*dS,A=Math.sin(Math.PI*Math.pow(v,.7)),C=A*gS,N=A*_S;if(this.trackersSeeded||(this.lastFeetY=t.y,this.lastGrounded=t.grounded,this.lastState=t.state,this.trackersSeeded=!0),t.grounded&&this.lastGrounded&&t.state===this.lastState){const O=t.y-this.lastFeetY;O>0&&(this.stepOffset=Math.min(jl,this.stepOffset+O))}this.lastFeetY=t.y,this.lastGrounded=t.grounded,this.lastState=t.state,this.stepOffset=vi(this.stepOffset,0,vS,i),this.stepOffset<xS&&(this.stepOffset=0);const U=(u-this.dip+g+y+C)*s,P=f*s,B=(this.strafeRoll+M+b+this.flickRoll)*s,V=(-this.dip*lS+w+I+N)*s;this.camera.position.set(t.x+o*P,t.y+t.eyeHeight+U-this.stepOffset,t.z+l*P),this.euler.set(Zt(t.pitch+V,-Si,Si),t.yaw,B,"YXZ"),this.camera.quaternion.setFromEuler(this.euler)}onEvent(t){switch(t.type){case"land":{const i=Math.min(nx,Math.abs(t.impactSpeed)*ix)*Sh*Math.E;i>this.dipVel&&(this.dipVel=i);break}case"jump":this.jumpTime=0;break;case"vault":this.vaultTime=0;break;case"mantle":this.mantleTime=0;break;case"walljump":this.flickRoll=-this.wallRollSign*pS;break;case"respawn":this.clearMotion();break}}reset(t){this.clearMotion(),this.fov=Vs,this.camera.fov=Vs,this.camera.updateProjectionMatrix(),this.camera.position.set(t.x,t.y+t.eyeHeight,t.z),this.euler.set(Zt(t.pitch,-Si,Si),t.yaw,0,"YXZ"),this.camera.quaternion.setFromEuler(this.euler)}clearMotion(){this.bobEnvelope=0,this.strafeRoll=0,this.wallRollT=0,this.wallRollSign=0,this.dip=0,this.dipVel=0,this.flickRoll=0,this.vaultTime=Gi,this.mantleTime=Vi,this.jumpTime=ia,this.stepOffset=0,this.trackersSeeded=!1}integrateDip(t){if(this.dip===0&&this.dipVel===0)return;const e=Sh;let i=t,s=SS;for(;i>1e-6&&s>0;){const r=Math.min(MS,i);i-=r,s-=1,this.dipVel+=(-2*e*this.dipVel-e*e*this.dip)*r,this.dip+=this.dipVel*r}Math.abs(this.dip)<1e-5&&Math.abs(this.dipVel)<1e-4&&(this.dip=0,this.dipVel=0)}}const TS=15659507,bS=14870248,AS=4870744,wS=14163748,au=12,ou=.27,lu=-.5,cu=-.06,RS=.35,sa=-.95,CS=1.2,PS=.05,LS=.5,IS=5,DS=14,hu=.16,NS=-.42,US=.115,FS=-.55,OS=.45,uu=1.2,BS=.75,kS=1.2,zS=.1,HS={px:-.04,py:-.03,pz:-.17,rx:-.12,ry:.1,rz:-.08},GS={px:.02,py:.03,pz:-.04,rx:.35,ry:-.06,rz:.12},VS={px:.06,py:.05,pz:-.06,rx:.3,ry:-.55,rz:.25};function Co(n,t,e,i){e<=0||(n.px=wt(n.px,t.px*i,e),n.py=wt(n.py,t.py,e),n.pz=wt(n.pz,t.pz,e),n.rx=wt(n.rx,t.rx,e),n.ry=wt(n.ry,t.ry*i,e),n.rz=wt(n.rz,t.rz*i,e))}class WS{group;camera;armL;armR;legsRoot;legL;legR;poseL;poseR;geometries;materials;wallReach;wallSide;landPulse;constructor(t){this.camera=t,this.geometries=[],this.materials=[],this.wallReach=0,this.wallSide=0,this.landPulse=0,this.poseL={px:0,py:0,pz:0,rx:sa,ry:0,rz:0},this.poseR={px:0,py:0,pz:0,rx:sa,ry:0,rz:0},this.group=new fn,this.group.name="playerBody",this.group.renderOrder=au,t.add(this.group);const e=this.makeMaterial(TS,.72),i=this.makeMaterial(bS,.62),s=this.makeMaterial(AS,.5),r=this.makeMaterial(wS,.45);this.armR=this.buildArm(e,i,s,1),this.armL=this.buildArm(e,i,s,-1),this.legsRoot=new fn,this.legsRoot.position.set(0,NS,0),this.legsRoot.visible=!1,this.group.add(this.legsRoot),this.legR=this.buildLeg(e,s,r,1),this.legL=this.buildLeg(e,s,r,-1)}setVisible(t){this.group.visible=t}update(t,e){const i=Zt(e,0,zS),s=t.stridePhase,r=t.grounded&&t.state==="ground"?bn(Rs,Xi,t.speed):0,a=Math.sin(s);this.landPulse=vi(this.landPulse,0,IS,i),t.state==="wallrun"&&t.wallSide!==0?(this.wallSide=t.wallSide,this.wallReach=Math.min(1,this.wallReach+i/hu)):this.wallReach=Math.max(0,this.wallReach-i/hu);const o=Zt(t.actionProgress,0,1),l=t.state==="vault"?Math.sin(Math.PI*Math.pow(o,.75)):0,c=t.state==="mantle"?bn(0,.3,o)*(1-bn(.8,1,o)):0;this.poseArm(this.poseR,1,a,r,l,c),this.poseArm(this.poseL,-1,-a,r,l,c),this.applyArm(this.armR,this.poseR,1),this.applyArm(this.armL,this.poseL,-1);const h=t.pitch<FS;if(this.legsRoot.visible=h,h){this.legsRoot.scale.setScalar(Zt(t.eyeHeight/hr,.35,1));const f=-t.pitch,u=1-bn(BS,kS,f),d=a*OS*r*u;this.legR.rotation.x=Math.min(f-d,uu),this.legL.rotation.x=Math.min(f+d,uu)}this.group.parent!==this.camera&&(this.camera.updateWorldMatrix(!0,!1),this.group.position.setFromMatrixPosition(this.camera.matrixWorld),this.group.quaternion.setFromRotationMatrix(this.camera.matrixWorld))}onEvent(t){switch(t.type){case"land":this.landPulse=Math.max(this.landPulse,Zt(Math.abs(t.impactSpeed)/DS,0,1));break;case"wallrunStart":this.wallSide=t.side;break;case"vault":case"mantle":this.landPulse=0;break;case"respawn":this.landPulse=0,this.wallReach=0,this.wallSide=0,this.legsRoot.visible=!1;break}}dispose(){this.group.parent&&this.group.parent.remove(this.group),this.group.clear();for(let t=0;t<this.geometries.length;t++)this.geometries[t].dispose();for(let t=0;t<this.materials.length;t++)this.materials[t].dispose();this.geometries.length=0,this.materials.length=0}poseArm(t,e,i,s,r,a){t.px=0,t.py=0,t.pz=-s*(.5+.5*i)*PS,t.rx=sa+s*CS*(.5+.5*i)+this.landPulse*LS,t.ry=0,t.rz=0;const o=e===this.wallSide?this.wallReach:0;Co(t,VS,o,e),Co(t,HS,r,e),Co(t,GS,a,e)}applyArm(t,e,i){t.position.set(ou*i+e.px,lu+e.py,cu+e.pz),t.rotation.set(Math.min(e.rx,RS),e.ry,e.rz)}makeMaterial(t,e){const i=new Hi({color:t,roughness:e,metalness:0});return this.materials.push(i),i}track(t){return this.geometries.push(t),t}addMesh(t,e,i,s,r,a){const o=new Je(e,i);o.position.set(s,r,a),o.castShadow=!1,o.receiveShadow=!1,o.frustumCulled=!1,o.renderOrder=au,o.matrixAutoUpdate=!1,o.updateMatrix(),t.add(o)}buildArm(t,e,i,s){const r=new fn;r.position.set(ou*s,lu,cu),r.rotation.set(sa,0,0),this.group.add(r);const a=this.track(new Zl(.046,.25,2,6));return a.rotateX(-Math.PI/2),this.addMesh(r,a,t,0,0,-.2),this.addMesh(r,this.track(new tn(.105,.105,.05)),i,0,0,-.055),this.addMesh(r,this.track(new tn(.085,.07,.12)),e,0,0,-.4),this.addMesh(r,this.track(new tn(.08,.05,.05)),e,0,.008,-.47),this.addMesh(r,this.track(new tn(.03,.045,.07)),e,-.05*s,-.01,-.37),r}buildLeg(t,e,i,s){const r=new fn;return r.position.set(US*s,0,0),this.legsRoot.add(r),this.addMesh(r,this.track(new tn(.125,.5,.125)),t,0,-.33,-.04),this.addMesh(r,this.track(new tn(.115,.075,.24)),t,0,-.645,-.13),this.addMesh(r,this.track(new tn(.12,.022,.245)),i,0,-.693,-.13),this.addMesh(r,this.track(new tn(.122,.022,.25)),e,0,-.714,-.13),r}}const XS=7,ra=.12,qS=.5,YS=.1,KS=1.6,ZS=2.2,$S=3,JS=2.5,QS=.05,jS=.55,tE=1.5;class eE{route;out;cursor;yaw;holdJump;holdSlide;holdInteract;actionFired;wallJumpFired;bestDistance;stuckTimer;prevJump;prevSlide;prevInteract;constructor(t){this.route=t,this.out={input:{forward:!1,back:!1,left:!1,right:!1,jump:!1,jumpPressed:!1,sprint:!1,slide:!1,slidePressed:!1,interact:!1,interactPressed:!1,lookX:0,lookY:0},desiredYaw:0,desiredPitch:0},this.cursor=0,this.yaw=0,this.holdJump=0,this.holdSlide=0,this.holdInteract=0,this.actionFired=!1,this.wallJumpFired=!1,this.bestDistance=1/0,this.stuckTimer=0,this.prevJump=!1,this.prevSlide=!1,this.prevInteract=!1}reset(t){this.cursor=t===void 0?0:t,this.yaw=0,this.holdJump=0,this.holdSlide=0,this.holdInteract=0,this.actionFired=!1,this.wallJumpFired=!1,this.bestDistance=1/0,this.stuckTimer=0,this.prevJump=!1,this.prevSlide=!1,this.prevInteract=!1,fu(this.out.input),this.out.desiredPitch=0}get index(){return this.cursor}get done(){return this.cursor>=this.route.length}update(t,e){const i=this.out,s=i.input;if(fu(s),i.desiredPitch=0,this.holdJump>0&&(this.holdJump-=e),this.holdSlide>0&&(this.holdSlide-=e),this.holdInteract>0&&(this.holdInteract-=e),this.cursor>=this.route.length)return this.yaw=t.yaw,i.desiredYaw=this.yaw,this.latchEdges(s),i;const r=this.route[this.cursor],a=r.pos[0]-t.x,o=r.pos[2]-t.z,l=ze(a,o),c=r.radius===void 0?ZS:r.radius;if(l>1e-4){const f=Math.atan2(-a,-o),u=Fa(this.yaw,f),d=XS*e;this.yaw=nE(this.yaw+Zt(u,-d,d))}i.desiredYaw=this.yaw,s.forward=!0,s.sprint=r.sprint!==!1;const h=r.actionAt===void 0?KS:r.actionAt;if(r.action!==void 0&&!this.actionFired&&l<=h)switch(this.actionFired=!0,r.action){case"jump":this.holdJump=ra;break;case"wallrun":this.holdJump=ra;break;case"slide":this.holdSlide=qS;break;case"vault":case"mantle":this.holdInteract=YS;break}return t.state==="wallrun"?!this.wallJumpFired&&(t.wallrunTime>=vr*jS||l<=c+tE)&&(this.wallJumpFired=!0,this.holdJump=ra):t.grounded&&(this.wallJumpFired=!1),l<this.bestDistance-QS?(this.bestDistance=l,this.stuckTimer=0):(this.stuckTimer+=e,this.stuckTimer>=JS&&(this.stuckTimer=0,this.holdJump=ra)),l<=c&&Math.abs(r.pos[1]-t.y)<=$S&&(this.cursor++,this.actionFired=!1,this.bestDistance=1/0,this.stuckTimer=0),s.jump=this.holdJump>0,s.slide=this.holdSlide>0,s.interact=this.holdInteract>0,this.latchEdges(s),i}latchEdges(t){t.jumpPressed=t.jump&&!this.prevJump,t.slidePressed=t.slide&&!this.prevSlide,t.interactPressed=t.interact&&!this.prevInteract,this.prevJump=t.jump,this.prevSlide=t.slide,this.prevInteract=t.interact}}function fu(n){n.forward=!1,n.back=!1,n.left=!1,n.right=!1,n.jump=!1,n.jumpPressed=!1,n.sprint=!1,n.slide=!1,n.slidePressed=!1,n.interact=!1,n.interactPressed=!1,n.lookX=0,n.lookY=0}function nE(n){return Fa(0,n)}const iE=2e3,sE=480,rE=`
<div class="rf-hud__vignette" id="hud-vignette" aria-hidden="true"></div>

<div class="rf-crosshair" id="hud-crosshair" aria-hidden="true">
  <i class="rf-crosshair__tick rf-crosshair__tick--up"></i>
  <i class="rf-crosshair__tick rf-crosshair__tick--right"></i>
  <i class="rf-crosshair__tick rf-crosshair__tick--down"></i>
  <i class="rf-crosshair__tick rf-crosshair__tick--left"></i>
  <span class="rf-crosshair__dot"></span>
</div>

<div class="rf-timer" id="hud-timer"><span class="rf-timer__main">0:00</span><span class="rf-timer__ms">.000</span></div>

<div class="rf-stats" id="hud-stats"><span class="rf-stats__label">FPS</span><span class="rf-stats__value">0</span></div>

<div class="rf-banner" id="hud-checkpoint" role="status" aria-live="polite">
  <div class="rf-banner__index"></div>
  <div class="rf-banner__name"></div>
</div>

<div class="rf-readout">
  <div class="rf-speed" id="hud-speed"><span class="rf-speed__value">0</span><span class="rf-speed__unit">m/s</span></div>
  <div class="rf-state" id="hud-state" data-state="ground">Run</div>
</div>

<div class="rf-hint" id="hud-hint" role="status" aria-live="polite"><span class="rf-hint__inner"></span></div>

<div class="rf-progress" id="hud-progress" aria-hidden="true"><span class="rf-progress__fill"></span></div>
`,aE=new Set(["WASD","SHIFT","CTRL","CONTROL","ALT","SPACE","SPACEBAR","ESC","ESCAPE","TAB","ENTER","MOUSE","LMB","RMB"]),oE=new Set(["W","A","S","D","E","R","F","Q","C","V","X","Z"]),Po=/[A-Z][A-Z0-9]*/g;function vn(n,t){const e=n.querySelector(t);if(e===null)throw new Error("HUD: markup is missing "+t);return e}function lE(n){return n<10?"0"+n:""+n}function cE(n){return n<10?"00"+n:n<100?"0"+n:""+n}function hE(n,t){switch(n){case"air":return"AIR";case"slide":return"SLIDE";case"wallrun":return"WALL RUN";case"vault":return"VAULT";case"mantle":return"MANTLE";case"ground":return t?"SPRINT":"RUN";default:return"RUN"}}function uE(n,t,e,i){if(aE.has(n))return!0;if(n.length!==1||!oE.has(n))return!1;const s=e>0?t.charAt(e-1):"",r=i<t.length?t.charAt(i):"";return s==="+"||s==="/"||r==="+"||r==="/"?!0:/^\s+to\b/i.test(t.slice(i))}function rr(n){const t=document.createElement("kbd");return t.className="rf-kbd",t.textContent=n,t}class fE{el;vignetteEl;timeMainEl;timeMsEl;speedEl;stateEl;bannerEl;bannerIndexEl;bannerNameEl;hintEl;hintInnerEl;statsEl;statsValueEl;progressFillEl;lastTimeMs=-1;lastTimeSec=-1;lastSpeed=-1;lastState="";lastHint=void 0;lastFps=-1;lastProgress=-1;statsShown=!1;shown=!0;bannerTimer=0;flashTimer=0;constructor(t){const e=document.createElement("div");e.className="rf-hud",e.innerHTML=rE,t.appendChild(e),this.el=e,this.vignetteEl=vn(e,"#hud-vignette"),this.timeMainEl=vn(e,".rf-timer__main"),this.timeMsEl=vn(e,".rf-timer__ms"),this.speedEl=vn(e,".rf-speed__value"),this.stateEl=vn(e,"#hud-state"),this.bannerEl=vn(e,"#hud-checkpoint"),this.bannerIndexEl=vn(e,".rf-banner__index"),this.bannerNameEl=vn(e,".rf-banner__name"),this.hintEl=vn(e,"#hud-hint"),this.hintInnerEl=vn(e,".rf-hint__inner"),this.statsEl=vn(e,"#hud-stats"),this.statsValueEl=vn(e,".rf-stats__value"),this.progressFillEl=vn(e,".rf-progress__fill"),this.stateEl.textContent="RUN",this.lastState="RUN"}setVisible(t){t!==this.shown&&(this.shown=t,this.el.classList.toggle("is-hidden",!t))}setTime(t){const e=Number.isFinite(t)?t:0,i=e>0?Math.floor(e*1e3):0;if(i===this.lastTimeMs)return;this.lastTimeMs=i;const s=i%1e3,r=(i-s)/1e3;if(r!==this.lastTimeSec){this.lastTimeSec=r;const a=r%60,o=(r-a)/60;this.timeMainEl.textContent=o+":"+lE(a)}this.timeMsEl.textContent="."+cE(s)}setSpeed(t){const e=Number.isFinite(t)?Math.max(0,Math.round(t)):0;e!==this.lastSpeed&&(this.lastSpeed=e,this.speedEl.textContent=""+e)}setState(t,e){const i=hE(t,e);i!==this.lastState&&(this.lastState=i,this.stateEl.textContent=i,this.stateEl.dataset.state=t==="ground"&&e?"sprint":t)}showCheckpoint(t,e,i){this.bannerIndexEl.textContent="CHECKPOINT "+e+" / "+i,this.bannerNameEl.textContent=t,this.bannerEl.classList.remove("is-active"),this.bannerEl.offsetWidth,this.bannerEl.classList.add("is-active"),this.bannerTimer!==0&&window.clearTimeout(this.bannerTimer),this.bannerTimer=window.setTimeout(()=>{this.bannerTimer=0,this.bannerEl.classList.remove("is-active")},iE)}showHint(t){if(t!==this.lastHint){if(this.lastHint=t,t===null||t.length===0){this.hintEl.classList.remove("is-active");return}this.renderHint(t),this.hintEl.classList.add("is-active")}}setStats(t,e){if(e!==this.statsShown&&(this.statsShown=e,this.statsEl.classList.toggle("is-active",e)),!e)return;const i=Number.isFinite(t)?Math.max(0,Math.round(t)):0;i!==this.lastFps&&(this.lastFps=i,this.statsValueEl.textContent=""+i)}flashRespawn(){this.vignetteEl.classList.remove("is-active"),this.vignetteEl.offsetWidth,this.vignetteEl.classList.add("is-active"),this.flashTimer!==0&&window.clearTimeout(this.flashTimer),this.flashTimer=window.setTimeout(()=>{this.flashTimer=0,this.vignetteEl.classList.remove("is-active")},sE)}setProgress(t){const e=Number.isFinite(t)?t<0?0:t>1?1:t:0,i=Math.round(e*1e3)/1e3;i!==this.lastProgress&&(this.lastProgress=i,this.progressFillEl.style.transform="scaleX("+i+")")}dispose(){this.bannerTimer!==0&&(window.clearTimeout(this.bannerTimer),this.bannerTimer=0),this.flashTimer!==0&&(window.clearTimeout(this.flashTimer),this.flashTimer=0),this.el.remove()}renderHint(t){const e=document.createDocumentFragment();let i=0;Po.lastIndex=0;let s=Po.exec(t);for(;s!==null;){const r=s[0],a=s.index,o=a+r.length;uE(r,t,a,o)&&(a>i&&e.appendChild(document.createTextNode(t.slice(i,a))),r==="WASD"?(e.appendChild(rr("W")),e.appendChild(rr("A")),e.appendChild(rr("S")),e.appendChild(rr("D"))):e.appendChild(rr(r)),i=o),s=Po.exec(t)}i<t.length&&e.appendChild(document.createTextNode(t.slice(i))),this.hintInnerEl.textContent="",this.hintInnerEl.appendChild(e)}}const du='button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',dE=[{keys:["W","A","S","D"],name:"Move"},{keys:["Mouse"],name:"Look"},{keys:["Shift"],name:"Sprint"},{keys:["Space"],name:"Jump"},{keys:["Ctrl","C"],name:"Slide"},{keys:["E"],name:"Vault / climb"},{keys:["R"],name:"Restart at checkpoint"},{keys:["Esc"],name:"Pause"}];function pE(){let n="";for(const t of dE){let e="";for(const i of t.keys)e+='<kbd class="rf-kbd">'+i+"</kbd>";n+='<div class="rf-keys__row"><div class="rf-keys__keys">'+e+'</div><div class="rf-keys__name">'+t.name+"</div></div>"}return n}const pu=pE(),mE=`
<section class="rf-screen rf-screen--main" id="screen-main" role="dialog" aria-modal="true" aria-labelledby="rf-title">
  <div class="rf-panel rf-panel--main">
    <div class="rf-main">
      <div class="rf-main__id">
        <h1 class="rf-title" id="rf-title">ROOFTOP FLOW</h1>
        <p class="rf-subtitle">First-person rooftop parkour</p>
        <dl class="rf-meta">
          <dt class="rf-label">Best time</dt>
          <dd class="rf-meta__value" id="main-best">No time set</dd>
        </dl>
      </div>
      <nav class="rf-actions" aria-label="Main menu">
        <button class="rf-btn rf-btn--primary" id="btn-start" type="button" data-action="start">START</button>
        <button class="rf-btn" id="btn-controls" type="button" data-action="controls">CONTROLS</button>
        <button class="rf-btn" id="btn-settings" type="button" data-action="settings">SETTINGS</button>
        <p class="rf-note">Click START, then move the mouse to look.<br />Press ESC at any time to pause.</p>
      </nav>
    </div>
  </div>
</section>

<section class="rf-screen rf-screen--controls" id="screen-controls" role="dialog" aria-modal="true" aria-labelledby="controls-heading">
  <div class="rf-panel rf-panel--wide">
    <p class="rf-eyebrow">Rooftop Flow</p>
    <h2 class="rf-heading" id="controls-heading">CONTROLS</h2>
    <div class="rf-split">
      <div class="rf-keys">${pu}</div>
      <div>
        <p class="rf-subheading">Technique</p>
        <ul class="rf-notes">
          <li>Red means traversable &mdash; vault it, run it, or land on it.</li>
          <li>Jump at a red panel with <kbd class="rf-kbd">W</kbd> held to run along the wall, then jump again to leave it.</li>
          <li>Sprint, then hold <kbd class="rf-kbd">Ctrl</kbd> to slide under the low ducts.</li>
          <li>Catch a ledge in mid-air while holding forward and you mantle it automatically.</li>
          <li>Speed is carried through vaults and slides &mdash; never stop moving.</li>
        </ul>
      </div>
    </div>
    <div class="rf-footer" data-slot="back"></div>
  </div>
</section>

<section class="rf-screen rf-screen--settings" id="screen-settings" role="dialog" aria-modal="true" aria-labelledby="settings-heading">
  <div class="rf-panel rf-panel--narrow">
    <p class="rf-eyebrow">Rooftop Flow</p>
    <h2 class="rf-heading" id="settings-heading">SETTINGS</h2>
    <div class="rf-fields">
      <div class="rf-field">
        <label class="rf-field__label" for="set-sensitivity">Mouse sensitivity</label>
        <output class="rf-field__value" id="val-sensitivity" for="set-sensitivity" aria-live="off">1.00</output>
        <input class="rf-range" id="set-sensitivity" type="range" min="0.25" max="3" step="0.05"
               aria-label="Mouse sensitivity" data-setting="sensitivity" />
        <span class="rf-field__hint">Multiplier on the look speed.</span>
      </div>
      <div class="rf-field">
        <label class="rf-field__label" for="set-camera-motion">Camera motion</label>
        <output class="rf-field__value" id="val-camera-motion" for="set-camera-motion" aria-live="off">100%</output>
        <input class="rf-range" id="set-camera-motion" type="range" min="0" max="1" step="0.05"
               aria-label="Camera motion" data-setting="cameraMotion" />
        <span class="rf-field__hint">Head bob, strafe roll and landing dip.</span>
      </div>
      <div class="rf-field">
        <label class="rf-field__label" for="set-volume">Volume</label>
        <output class="rf-field__value" id="val-volume" for="set-volume" aria-live="off">100%</output>
        <input class="rf-range" id="set-volume" type="range" min="0" max="1" step="0.05"
               aria-label="Volume" data-setting="volume" />
        <span class="rf-field__hint">Master level for footsteps, wind and chimes.</span>
      </div>
      <div class="rf-field">
        <label class="rf-field__label" for="set-high-quality">High quality</label>
        <input class="rf-check" id="set-high-quality" type="checkbox" data-setting="highQuality" />
        <span class="rf-field__hint">Sharper shadows and richer lighting.</span>
      </div>
      <div class="rf-field">
        <label class="rf-field__label" for="set-stats">Show stats</label>
        <input class="rf-check" id="set-stats" type="checkbox" data-setting="showStats" />
        <span class="rf-field__hint">Frame rate readout in the corner.</span>
      </div>
    </div>
    <div class="rf-footer" data-slot="back"></div>
  </div>
</section>

<section class="rf-screen rf-screen--pause" id="screen-pause" role="dialog" aria-modal="true" aria-labelledby="pause-heading">
  <div class="rf-panel rf-panel--wide">
    <p class="rf-eyebrow">Rooftop Flow</p>
    <h2 class="rf-heading" id="pause-heading">PAUSED</h2>
    <div class="rf-split">
      <nav class="rf-actions" aria-label="Pause menu">
        <button class="rf-btn rf-btn--primary" id="btn-resume" type="button" data-action="resume">RESUME</button>
        <button class="rf-btn" id="btn-restart-checkpoint" type="button" data-action="restart-checkpoint">RESTART CHECKPOINT</button>
        <button class="rf-btn" id="btn-restart-level" type="button" data-action="restart-level">RESTART LEVEL</button>
        <button class="rf-btn" id="btn-pause-settings" type="button" data-action="settings">SETTINGS</button>
        <button class="rf-btn" id="btn-quit" type="button" data-action="quit">MAIN MENU</button>
      </nav>
      <div>
        <p class="rf-subheading">Controls</p>
        <div class="rf-keys">${pu}</div>
      </div>
    </div>
  </div>
</section>

<section class="rf-screen rf-screen--finish" id="screen-finish" role="dialog" aria-modal="true" aria-labelledby="finish-heading">
  <div class="rf-panel rf-panel--narrow">
    <p class="rf-eyebrow">Rooftop Flow</p>
    <h2 class="rf-heading rf-heading--huge" id="finish-heading">LEVEL COMPLETE</h2>
    <p class="rf-finish__time" id="finish-time">0:00.000</p>
    <div class="rf-finish__rule" aria-hidden="true"></div>
    <div class="rf-finish__row">
      <p class="rf-finish__best">Best <span id="finish-best">&mdash;</span></p>
      <p class="rf-badge" id="finish-badge" hidden>New best</p>
    </div>
    <nav class="rf-actions rf-actions--row" aria-label="Finish menu">
      <button class="rf-btn rf-btn--primary" id="btn-finish-restart" type="button" data-action="finish-restart">RESTART</button>
      <button class="rf-btn" id="btn-finish-menu" type="button" data-action="finish-menu">MAIN MENU</button>
    </nav>
  </div>
</section>
`;function Ce(n,t){const e=n.querySelector(t);if(e===null)throw new Error("Menu: markup is missing "+t);return e}function vs(n,t,e,i){return Number.isFinite(n)?n<t?t:n>e?e:n:i}function gE(n){return n<10?"0"+n:""+n}function _E(n){return n<10?"00"+n:n<100?"0"+n:""+n}function Lo(n){const t=Number.isFinite(n)?n:0,e=t>0?Math.floor(t*1e3):0,i=e%1e3,s=(e-i)/1e3,r=s%60;return(s-r)/60+":"+gE(r)+"."+_E(i)}function mu(n){return Math.round(n*100)+"%"}class vE{el;callbacks;settings;screens;backBtn;mainBestEl;finishTimeEl;finishBestEl;finishBadgeEl;sensitivityInput;motionInput;volumeInput;qualityInput;statsInput;sensitivityOut;motionOut;volumeOut;current=null;returnTo="main";bestTime=null;handleClick=t=>{const e=t.target;if(!(e instanceof Element))return;const i=e.closest("[data-action]");if(i!==null)switch(i.getAttribute("data-action")){case"start":this.hide(),this.callbacks.onStart();break;case"resume":this.hide(),this.callbacks.onResume();break;case"restart-checkpoint":this.hide(),this.callbacks.onRestartCheckpoint();break;case"restart-level":case"finish-restart":this.hide(),this.callbacks.onRestartLevel();break;case"quit":case"finish-menu":this.callbacks.onQuitToMenu();break;case"controls":this.showControls();break;case"settings":this.showSettings();break;case"back":this.goBack();break}};handleKeyDown=t=>{if(this.current===null)return;if(t.key==="Escape"){(this.current==="controls"||this.current==="settings")&&(t.preventDefault(),t.stopPropagation(),this.goBack());return}if(t.key!=="Tab")return;const e=this.screens[this.current],i=e.querySelectorAll(du);if(i.length===0)return;const s=i[0],r=i[i.length-1],a=document.activeElement,o=a instanceof HTMLElement&&e.contains(a);t.shiftKey?(!o||a===s)&&(t.preventDefault(),r.focus()):(!o||a===r)&&(t.preventDefault(),s.focus())};handleInput=()=>{this.settings=this.readInputs(),this.syncReadouts(),this.callbacks.onSettingsChange({sensitivity:this.settings.sensitivity,cameraMotion:this.settings.cameraMotion,volume:this.settings.volume,highQuality:this.settings.highQuality,showStats:this.settings.showStats})};constructor(t,e,i){const s=document.createElement("div");s.className="rf-menu",s.innerHTML=mE,t.appendChild(s),this.el=s,this.callbacks=i,this.settings={sensitivity:vs(e.sensitivity,.25,3,1),cameraMotion:vs(e.cameraMotion,0,1,1),volume:vs(e.volume,0,1,.8),highQuality:e.highQuality===!0,showStats:e.showStats===!0},this.screens={main:Ce(s,"#screen-main"),controls:Ce(s,"#screen-controls"),settings:Ce(s,"#screen-settings"),pause:Ce(s,"#screen-pause"),finish:Ce(s,"#screen-finish")},this.mainBestEl=Ce(s,"#main-best"),this.finishTimeEl=Ce(s,"#finish-time"),this.finishBestEl=Ce(s,"#finish-best"),this.finishBadgeEl=Ce(s,"#finish-badge"),this.sensitivityInput=Ce(s,"#set-sensitivity"),this.motionInput=Ce(s,"#set-camera-motion"),this.volumeInput=Ce(s,"#set-volume"),this.qualityInput=Ce(s,"#set-high-quality"),this.statsInput=Ce(s,"#set-stats"),this.sensitivityOut=Ce(s,"#val-sensitivity"),this.motionOut=Ce(s,"#val-camera-motion"),this.volumeOut=Ce(s,"#val-volume");const r=document.createElement("button");r.type="button",r.id="btn-back",r.className="rf-btn rf-btn--quiet",r.setAttribute("data-action","back"),r.textContent="BACK",this.backBtn=r,Ce(this.screens.controls,'[data-slot="back"]').appendChild(r),this.syncInputs(),s.addEventListener("click",this.handleClick),s.addEventListener("keydown",this.handleKeyDown),this.sensitivityInput.addEventListener("input",this.handleInput),this.motionInput.addEventListener("input",this.handleInput),this.volumeInput.addEventListener("input",this.handleInput),this.qualityInput.addEventListener("input",this.handleInput),this.statsInput.addEventListener("input",this.handleInput)}showMain(t){this.bestTime=t,this.mainBestEl.textContent=t===null?"No time set":Lo(t),this.showScreen("main")}showPause(){this.showScreen("pause")}showFinish(t,e,i){this.bestTime=e,this.finishTimeEl.textContent=Lo(t),this.finishBestEl.textContent=e===null?"--:--":Lo(e),this.finishBadgeEl.hidden=!i,this.showScreen("finish")}showControls(){this.returnTo=this.current==="pause"?"pause":"main",this.mountBack("controls"),this.showScreen("controls")}hide(){this.current!==null&&(this.screens[this.current].classList.remove("is-active"),this.current=null);const t=document.activeElement;t instanceof HTMLElement&&this.el.contains(t)&&t.blur()}get visible(){return this.current!==null}dispose(){this.el.removeEventListener("click",this.handleClick),this.el.removeEventListener("keydown",this.handleKeyDown),this.sensitivityInput.removeEventListener("input",this.handleInput),this.motionInput.removeEventListener("input",this.handleInput),this.volumeInput.removeEventListener("input",this.handleInput),this.qualityInput.removeEventListener("input",this.handleInput),this.statsInput.removeEventListener("input",this.handleInput),this.el.remove()}showSettings(){this.returnTo=this.current==="pause"?"pause":"main",this.syncInputs(),this.mountBack("settings"),this.showScreen("settings")}goBack(){this.current!=="controls"&&this.current!=="settings"||(this.returnTo==="pause"?this.showPause():this.showMain(this.bestTime))}mountBack(t){const e=Ce(this.screens[t],'[data-slot="back"]');this.backBtn.parentNode!==e&&e.appendChild(this.backBtn)}showScreen(t){this.current!==null&&this.current!==t&&this.screens[this.current].classList.remove("is-active");const e=this.screens[t];e.classList.add("is-active"),e.scrollTop=0;const i=e.querySelector(".rf-panel");i!==null&&(i.scrollTop=0),this.current=t;const s=e.querySelector(du);s!==null&&s.focus()}readInputs(){return{sensitivity:vs(parseFloat(this.sensitivityInput.value),.25,3,this.settings.sensitivity),cameraMotion:vs(parseFloat(this.motionInput.value),0,1,this.settings.cameraMotion),volume:vs(parseFloat(this.volumeInput.value),0,1,this.settings.volume),highQuality:this.qualityInput.checked,showStats:this.statsInput.checked}}syncInputs(){this.sensitivityInput.value=""+this.settings.sensitivity,this.motionInput.value=""+this.settings.cameraMotion,this.volumeInput.value=""+this.settings.volume,this.qualityInput.checked=this.settings.highQuality,this.statsInput.checked=this.settings.showStats,this.syncReadouts()}syncReadouts(){this.sensitivityOut.textContent=this.settings.sensitivity.toFixed(2),this.motionOut.textContent=mu(this.settings.cameraMotion),this.volumeOut.textContent=mu(this.settings.volume)}}const gu=.55,Oi=.006,xE=.05,Pl=2,ME=5370791,SE=3107609,EE=.14,yE=1450,TE=2050,_u=.06,bE=.09,AE=.13,wE=.2,vu=2.5,xu=.17,RE=1700,CE=420,Io=.09,PE=.13,LE=840,IE=560,Do=.13,Mu=.32,DE=.085,No=240,NE=1700,Su=.35,UE=.3,Eu=1.5;function FE(n){const t=Math.max(1,Math.floor(n.sampleRate*Pl)),e=n.createBuffer(1,t,n.sampleRate),i=e.getChannelData(0),s=Ls(ME);for(let r=0;r<t;r++)i[r]=s()*2-1;return e}function yu(n,t,e,i,s){const r=n.gain,a=t+i+s;r.value=1e-4,r.setValueAtTime(1e-4,t),r.exponentialRampToValueAtTime(Math.max(e,2e-4),t+i),r.exponentialRampToValueAtTime(1e-4,a),r.setValueAtTime(0,a)}function Uo(n,t,e,i){const s=n.value;n.cancelScheduledValues(e),n.setValueAtTime(s,e),n.setTargetAtTime(t,e,i)}class OE{bus=null;wind=null;slide=null;wallrun=null;vol=.6;lastStepAt=-1;rng;disposed=!1;constructor(){this.rng=Ls(SE)}resume(){if(!this.disposed){if(this.bus===null){if(typeof AudioContext>"u")return;let t;try{t=new AudioContext({latencyHint:"interactive"})}catch{return}const e=t.createDynamicsCompressor();e.threshold.value=-14,e.knee.value=22,e.ratio.value=6,e.attack.value=.004,e.release.value=.18,e.connect(t.destination);const i=t.createGain();i.gain.value=this.vol*gu,i.connect(e),this.bus={ctx:t,comp:e,master:i,noise:FE(t)}}this.bus.ctx.state!=="running"&&this.bus.ctx.resume().catch(()=>{})}}setVolume(t){this.vol=Zt(t,0,1);const e=this.live();e!==null&&Uo(e.master.gain,this.vol*gu,e.ctx.currentTime+Oi,xE)}get volume(){return this.vol}handle(t){(t.type==="slideEnd"||t.type==="respawn")&&this.endSlide(Io),(t.type==="wallrunEnd"||t.type==="respawn")&&this.endWallrun(Do);const e=this.live();if(e===null)return;const i=e.ctx.currentTime+Oi;switch(t.type){case"footstep":this.footstep(e,i,t.sprinting);break;case"land":this.land(e,i,t.impactSpeed);break;case"slideStart":this.beginSlide(e,i);break;case"wallrunStart":this.beginWallrun(e,i,t.side);break;case"jump":this.tone(e,i,"triangle",230,520,.1,.006,.1),this.burst(e,i,"bandpass",2300,.9,.05,.004,.05);break;case"walljump":this.tone(e,i,"triangle",320,135,.15,.005,.15),this.burst(e,i,"bandpass",1750,.8,.12,.004,.08);break;case"vault":this.burst(e,i,"bandpass",1550,.7,.13,.005,.12),this.tone(e,i,"sine",140,80,.09,.005,.1),this.burst(e,i+Gi*.8,"lowpass",900,.7,.09,.004,.09);break;case"mantle":this.burst(e,i,"bandpass",980,.6,.12,.012,.2),this.burst(e,i+Vi*.85,"lowpass",760,.7,.1,.004,.11),this.tone(e,i+Vi*.85,"sine",95,60,.08,.005,.12);break;case"respawn":this.tone(e,i,"sine",190,58,.11,.01,.3),this.burst(e,i,"lowpass",260,.6,.08,.02,.26);break}}setWind(t){const e=this.live();if(e===null)return;const i=Zt((t-Mu)/(1-Mu),0,1),s=i*i;if(s<=0&&this.wind===null)return;const r=e.ctx.currentTime+Oi,a=No+s*(NE-No);this.wind===null&&(this.wind=this.startLoop(e,r,"lowpass",No,.4,0,0)),Uo(this.wind.gain.gain,s*DE,r,Su),Uo(this.wind.filter.frequency,a,r,Su)}checkpoint(){const t=this.live();if(t===null)return;const e=t.ctx.currentTime+Oi;this.tone(t,e,"sine",880,880,.12,.012,.4),this.tone(t,e+.13,"sine",1318.51,1318.51,.1,.012,.55)}finish(){const t=this.live();if(t===null)return;const e=t.ctx.currentTime+Oi,i=[523.25,659.26,783.99,1046.5];for(let s=0;s<i.length;s++){const r=s===i.length-1,a=i[s];this.tone(t,e+s*.105,"sine",a,a,r?.12:.1,.01,r?.7:.35)}}uiClick(){const t=this.live();if(t===null)return;const e=t.ctx.currentTime+Oi;this.tone(t,e,"sine",880,880,.05,.003,.05),this.burst(t,e,"highpass",3200,.7,.025,.002,.02)}suspendAmbient(){this.endSlide(Io),this.endWallrun(Do),this.stopLoop(this.wind,UE),this.wind=null}dispose(){if(this.disposed)return;this.disposed=!0,this.endSlide(0),this.endWallrun(0),this.stopLoop(this.wind,0),this.wind=null;const t=this.bus;if(this.bus=null,t!==null){try{t.master.disconnect(),t.comp.disconnect()}catch{}t.ctx.close().catch(()=>{})}}live(){const t=this.bus;return t===null||this.disposed||t.ctx.state!=="running"?null:t}burst(t,e,i,s,r,a,o,l){const c=t.ctx.createBufferSource();c.buffer=t.noise;const h=t.ctx.createBiquadFilter();h.type=i,h.frequency.value=s,h.Q.value=r;const f=t.ctx.createGain();yu(f,e,a,o,l),c.connect(h).connect(f).connect(t.master),c.start(e,this.rng()*(Pl-.5)),c.stop(e+o+l+.02),c.onended=()=>{c.disconnect(),h.disconnect(),f.disconnect()}}tone(t,e,i,s,r,a,o,l){const c=t.ctx.createOscillator();c.type=i,c.frequency.setValueAtTime(s,e),r!==s&&c.frequency.exponentialRampToValueAtTime(r,e+o+l*.8);const h=t.ctx.createGain();yu(h,e,a,o,l),c.connect(h).connect(t.master),c.start(e),c.stop(e+o+l+.02),c.onended=()=>{c.disconnect(),h.disconnect()}}startLoop(t,e,i,s,r,a,o){const l=t.ctx.createBufferSource();l.buffer=t.noise,l.loop=!0;const c=t.ctx.createBiquadFilter();c.type=i,c.frequency.setValueAtTime(s,e),c.Q.value=r;const h=t.ctx.createGain();h.gain.value=1e-4,h.gain.setValueAtTime(1e-4,e);const f=[l,c,h];if(l.connect(c).connect(h),a!==0){const u=t.ctx.createStereoPanner();u.pan.value=Zt(a,-1,1),h.connect(u).connect(t.master),f.push(u)}else h.connect(t.master);return l.start(e,this.rng()*(Pl-.1)),o>0&&l.stop(e+o),l.onended=()=>{for(let u=0;u<f.length;u++)f[u].disconnect()},{src:l,gain:h,filter:c,chain:f}}stopLoop(t,e){if(t===null)return;const i=this.bus===null?null:this.bus.ctx;if(i!==null&&i.state==="running"&&e>0){const s=i.currentTime+Oi,r=t.gain.gain,a=r.value;r.cancelScheduledValues(s),r.setValueAtTime(a,s),r.linearRampToValueAtTime(0,s+e),t.src.stop(s+e+.02)}else try{t.gain.gain.value=0,t.src.stop()}catch{}}footstep(t,e,i){if(e-this.lastStepAt<EE)return;this.lastStepAt=e;const s=(i?TE:yE)*(.85+this.rng()*.3),r=_u+this.rng()*(bE-_u),a=i?wE:AE;this.burst(t,e,"bandpass",s,.9,a,.004,r),this.tone(t,e,"sine",i?88:74,52,i?.085:.055,.005,.07)}land(t,e,i){const s=Ua*2-vu,r=Zt((Math.abs(i)-vu)/s,0,1);this.tone(t,e,"sine",78-18*r,40,.1+.22*r,.005,.16+.14*r),this.burst(t,e,"lowpass",320+1500*r,.7,.05+.16*r,.004,.09+.1*r)}beginSlide(t,e){this.endSlide(.02);const i=this.startLoop(t,e,"bandpass",RE,.8,0,ga+Eu);i.gain.gain.linearRampToValueAtTime(xu,e+Io),i.gain.gain.linearRampToValueAtTime(xu*.3,e+ga),i.filter.frequency.exponentialRampToValueAtTime(CE,e+ga),this.slide=i,this.burst(t,e,"bandpass",1300,.7,.11,.006,.12)}endSlide(t){this.stopLoop(this.slide,t),this.slide=null}beginWallrun(t,e,i){this.endWallrun(.02);const s=this.startLoop(t,e,"bandpass",LE,1.4,i*.5,vr+Eu);s.gain.gain.linearRampToValueAtTime(PE,e+Do),s.filter.frequency.exponentialRampToValueAtTime(IE,e+vr),this.wallrun=s,this.burst(t,e,"bandpass",1100,.8,.12,.004,.07)}endWallrun(t){this.stopLoop(this.wallrun,t),this.wallrun=null}}function Pf(){try{return typeof localStorage>"u"?null:localStorage}catch{return null}}function BE(n){const t=Pf();if(t===null)return null;try{return t.getItem(n)}catch{return null}}function kE(n,t){const e=Pf();if(e!==null)try{e.setItem(n,t)}catch{}}class zE{phase="menu";time=0;checkpoint=0;finished=!1;bestTime=null;result=null;constructor(){this.loadBest()}reset(){this.phase="menu",this.time=0,this.checkpoint=0,this.finished=!1,this.result=null}startRun(){this.time=0,this.checkpoint=0,this.finished=!1,this.result=null,this.phase="playing"}tick(t){this.phase!=="playing"||this.finished||!Number.isFinite(t)||t<=0||(this.time+=t)}finish(){const t=this.result;if(this.finished&&t!==null)return{time:t.time,best:t.best,isNewBest:t.isNewBest};const e=Number.isFinite(this.time)?this.time:0,i=this.bestTime,s=i===null||!Number.isFinite(i)||e<i;s&&(this.bestTime=e,kE(Eh,String(e)));const r=this.bestTime===null?e:this.bestTime;return this.finished=!0,this.phase="finished",this.result={time:e,best:r,isNewBest:s},{time:e,best:r,isNewBest:s}}loadBest(){const t=BE(Eh);if(t===null||t.trim()===""){this.bestTime=null;return}const e=Number(t);this.bestTime=Number.isFinite(e)&&e>=0?e:null}}const Lf=.25,If=3;function Df(){try{return typeof localStorage>"u"?null:localStorage}catch{return null}}function Es(n,t,e,i){let s;if(typeof n=="number")s=n;else if(typeof n=="string"&&n.trim()!=="")s=Number(n);else return t;return Number.isFinite(s)?Zt(s,e,i):t}function Ca(n,t){return typeof n=="boolean"?n:typeof n=="number"?n!==0:n==="true"?!0:n==="false"?!1:t}function Nf(){return{sensitivity:1,cameraMotion:1,volume:.7,highQuality:!0,showStats:!1}}function HE(){const n=Nf(),t=Df();if(t===null)return n;let e=null;try{e=t.getItem(_f)}catch{return n}if(e===null||e==="")return n;let i;try{i=JSON.parse(e)}catch{return n}if(typeof i!="object"||i===null||Array.isArray(i))return n;const s=i;return{sensitivity:Es(s.sensitivity,n.sensitivity,Lf,If),cameraMotion:Es(s.cameraMotion,n.cameraMotion,0,1),volume:Es(s.volume,n.volume,0,1),highQuality:Ca(s.highQuality,n.highQuality),showStats:Ca(s.showStats,n.showStats)}}function GE(n){const t=Df();if(t===null)return;const e=Nf(),i={sensitivity:Es(n.sensitivity,e.sensitivity,Lf,If),cameraMotion:Es(n.cameraMotion,e.cameraMotion,0,1),volume:Es(n.volume,e.volume,0,1),highQuality:Ca(n.highQuality,e.highQuality),showStats:Ca(n.showStats,e.showStats)};try{t.setItem(_f,JSON.stringify(i))}catch{}}const aa=46,VE=4.5,oa=190;class WE{canvas;renderer;scene=new Wu;camera;sky;materials;levelGroup;markers;city;sun;hemi;world;controller;checkpoints;fpsCamera;body;runner;input;hud;menu;audio;state=new zE;settings;composer=null;frameInput=bh();stepInput=bh();renderSnap=Cl();rafId=0;lastTime=0;accumulator=0;elapsed=0;timeScale=1;autopilotOn=!1;disposed=!1;fpsEstimate=60;hintTimer=0;currentHint=null;awaitingLock=!1;progress=0;constructor(t){this.canvas=t.canvas,this.settings=HE(),this.renderer=new nv({canvas:this.canvas,antialias:!0,powerPreference:"high-performance",stencil:!1}),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),this.renderer.setSize(window.innerWidth,window.innerHeight,!1),this.renderer.outputColorSpace=$e,this.renderer.toneMapping=Pa,this.renderer.toneMappingExposure=3.3,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=Au,this.renderer.info.autoReset=!1,this.scene.fog=new Yl(ax,ox),this.sky=yM(this.renderer,this.scene),this.camera=new Ln(82,window.innerWidth/window.innerHeight,.06,4200),this.scene.add(this.camera),this.hemi=new ep(8830455,7238520,.38),this.scene.add(this.hemi),this.sun=new sp(16774372,4.8),this.sun.castShadow=!0,this.sun.shadow.mapSize.set(this.settings.highQuality?2048:1024,this.settings.highQuality?2048:1024),this.sun.shadow.camera.near=1,this.sun.shadow.camera.far=oa*2.2,this.sun.shadow.camera.left=-aa,this.sun.shadow.camera.right=aa,this.sun.shadow.camera.top=aa,this.sun.shadow.camera.bottom=-aa,this.sun.shadow.bias=-9e-4,this.sun.shadow.normalBias=.035,this.scene.add(this.sun),this.scene.add(this.sun.target),this.materials=new uM(this.renderer,this.sky.envMap),this.levelGroup=Wx(Pn,this.materials),this.scene.add(this.levelGroup),this.markers=Yx(Pn,this.materials),this.scene.add(this.markers.group),this.city=RM(Pn.bounds,this.materials),this.scene.add(this.city.group),this.world=new Sx(Pn.brushes),this.controller=new iS(this.world),this.checkpoints=new CM(Pn),this.runner=new eE(Pn.route),this.fpsCamera=new yS(this.camera),this.body=new WS(this.camera),this.body.setVisible(!1),this.audio=new OE,this.hud=new fE(t.hudRoot),this.hud.setVisible(!1),this.menu=new vE(t.menuRoot,this.settings,{onStart:()=>this.startRun(),onResume:()=>this.resume(),onRestartLevel:()=>this.restartLevel(),onRestartCheckpoint:()=>this.restartCheckpoint(),onQuitToMenu:()=>this.quitToMenu(),onSettingsChange:e=>this.applySettings(e)}),this.input=new fx(this.canvas),this.input.onPauseKey=()=>this.togglePause(),this.input.onRestartKey=()=>{this.state.phase==="playing"&&this.restartCheckpoint()},this.input.onLockChange=e=>{!e&&this.state.phase==="playing"&&this.pause(),e&&this.awaitingLock&&(this.awaitingLock=!1,this.hud.showHint(null))},this.input.onLockFailed=()=>{this.state.phase==="playing"&&(this.awaitingLock=!0,this.currentHint=null,this.hintTimer=0,this.hud.showHint("CLICK TO LOOK"))},this.applySettings(this.settings),this.resetPlayerToStart(),this.state.loadBest(),this.input.setEnabled(!1),this.menu.showMain(this.state.bestTime),window.addEventListener("resize",this.onResize),document.addEventListener("visibilitychange",this.onVisibility),this.canvas.addEventListener("pointerdown",this.onCanvasPointerDown),this.installTestHook()}start(){this.rafId||(this.lastTime=performance.now(),this.rafId=requestAnimationFrame(this.tick))}dispose(){this.disposed||(this.disposed=!0,cancelAnimationFrame(this.rafId),this.rafId=0,window.removeEventListener("resize",this.onResize),document.removeEventListener("visibilitychange",this.onVisibility),this.canvas.removeEventListener("pointerdown",this.onCanvasPointerDown),this.input.dispose(),this.hud.dispose(),this.menu.dispose(),this.audio.dispose(),this.body.dispose(),this.city.dispose(),kh(this.markers.group),kh(this.levelGroup),this.sky.dispose(),this.materials.dispose(),this.teardownComposer(),this.renderer.dispose(),delete window.__rf)}startRun(){this.audio.resume(),this.audio.setVolume(this.settings.volume),this.checkpoints.reset(),this.state.reset(),this.resetPlayerToStart(),this.state.startRun(),this.progress=0,this.awaitingLock=!1,this.currentHint=null,this.hintTimer=0,this.hud.showHint(null),this.hud.setProgress(0),this.hud.setVisible(!0),this.body.setVisible(!0),this.menu.hide(),this.input.setEnabled(!0),this.input.requestLock(),this.fpsCamera.reset(this.controller.snapshot)}restartLevel(){this.startRun()}restartCheckpoint(){const t=this.checkpoints.spawn();this.controller.respawn(t.x,t.y,t.z,t.yaw),this.fpsCamera.reset(this.controller.snapshot),this.hud.flashRespawn(),this.syncRunnerToPlayer(),this.state.phase==="paused"&&this.resume()}pause(){this.state.phase==="playing"&&(this.state.phase="paused",this.input.setEnabled(!1),this.input.exitLock(),this.audio.suspendAmbient(),this.currentHint=null,this.hintTimer=0,this.hud.showHint(null),this.menu.showPause())}resume(){this.state.phase==="paused"&&(this.state.phase="playing",this.menu.hide(),this.input.setEnabled(!0),this.input.requestLock(),this.audio.resume(),this.accumulator=0,this.lastTime=performance.now())}togglePause(){this.state.phase==="playing"?this.pause():this.state.phase==="paused"&&this.resume()}quitToMenu(){this.state.phase="menu",this.state.reset(),this.checkpoints.reset(),this.resetPlayerToStart(),this.autopilotOn=!1,this.input.setEnabled(!1),this.input.exitLock(),this.audio.suspendAmbient(),this.hud.setVisible(!1),this.body.setVisible(!1),this.awaitingLock=!1,this.currentHint=null,this.hintTimer=0,this.hud.showHint(null),this.menu.showMain(this.state.bestTime)}finishRun(){if(this.state.phase!=="playing")return;const t=this.state.finish();this.state.phase="finished",this.input.setEnabled(!1),this.input.exitLock(),this.audio.finish(),this.audio.suspendAmbient(),this.hud.setVisible(!1),this.currentHint=null,this.hintTimer=0,this.hud.showHint(null),this.body.setVisible(!1),this.menu.showFinish(t.time,t.best,t.isNewBest)}resetPlayerToStart(){const t=Pn.checkpoints[0];this.controller.respawn(t.spawn[0],t.spawn[1],t.spawn[2],t.yaw),this.fpsCamera.reset(this.controller.snapshot),this.runner.reset(0),this.controller.events.length=0}applySettings(t){this.settings=t,GE(t),this.fpsCamera.setMotionScale(t.cameraMotion),this.audio.setVolume(t.volume),this.hud.setStats(this.fpsEstimate,t.showStats);const e=t.highQuality?2048:1024;this.sun.shadow.mapSize.x!==e&&(this.sun.shadow.mapSize.set(e,e),this.sun.shadow.map?.dispose(),this.sun.shadow.map=null),this.setupComposer()}teardownComposer(){if(this.composer){for(const t of this.composer.passes)t.dispose?.();this.composer.dispose(),this.composer=null}}setupComposer(){if(!this.settings.highQuality){this.teardownComposer();return}if(!this.composer)try{const t=new lv(this.renderer);t.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),t.setSize(window.innerWidth,window.innerHeight),t.addPass(new cv(this.scene,this.camera));const e=new ws(new Dt(window.innerWidth,window.innerHeight),.32,.65,.92);t.addPass(e),t.addPass(new uv),this.composer=t}catch{this.composer=null}}tick=t=>{if(this.disposed)return;this.rafId=requestAnimationFrame(this.tick);let e=(t-this.lastTime)/1e3;this.lastTime=t,(!Number.isFinite(e)||e<0)&&(e=0),e=Math.min(e,fv),e>0&&(this.fpsEstimate+=(1/e-this.fpsEstimate)*.08),this.elapsed+=e;const i=this.state.phase==="playing";if(i){this.accumulator+=e*this.timeScale;let s=0;for(;this.accumulator>=ei&&s<fh&&(this.fixedStep(s===0),this.accumulator-=ei,s++,this.state.phase==="playing"););s>=fh&&(this.accumulator=0)}else this.accumulator=0,this.input.consume(this.frameInput);this.render(e,i?this.accumulator/ei:1)};fixedStep(t){const e=this.controller.snapshot;if(this.autopilotOn){const i=this.runner.update(e,ei);this.controller.setLook(i.desiredYaw,i.desiredPitch),this.controller.step(i.input,ei)}else t?(this.input.consume(this.frameInput),this.controller.applyLook(this.frameInput.lookX,this.frameInput.lookY,this.settings.sensitivity),XE(this.frameInput,this.stepInput)):(this.stepInput.jumpPressed=!1,this.stepInput.slidePressed=!1,this.stepInput.interactPressed=!1),this.stepInput.lookX=0,this.stepInput.lookY=0,this.controller.step(this.stepInput,ei);this.state.tick(ei),this.postStep()}postStep(){const t=this.controller.snapshot;if(this.checkpoints.atFinish(t.x,t.y,t.z)){this.finishRun();return}const e=this.checkpoints.update(t.x,t.y,t.z);e&&(this.state.checkpoint=e.id,this.hud.showCheckpoint(e.name,e.id,this.checkpoints.total-1),this.audio.checkpoint());const i=this.checkpoints.hintAt(t.x,t.y,t.z);i&&i.text!==this.currentHint?(this.currentHint=i.text,this.hintTimer=VE,this.hud.showHint(i.text)):this.hintTimer>0&&(this.hintTimer-=ei,this.hintTimer<=0&&this.hud.showHint(null)),this.awaitingLock&&this.input.locked&&(this.awaitingLock=!1,this.hud.showHint(null));const s=this.checkpoints.spawn().y;if(t.y<sx||t.y<s-rx){const r=this.checkpoints.spawn();this.controller.respawn(r.x,r.y,r.z,r.yaw),this.fpsCamera.reset(this.controller.snapshot),this.hud.flashRespawn(),this.syncRunnerToPlayer()}}syncRunnerToPlayer(){const t=this.controller.snapshot;let e=0,i=1/0;for(let s=0;s<Pn.route.length;s++){const r=Pn.route[s].pos,a=(r[0]-t.x)*(r[0]-t.x)+(r[2]-t.z)*(r[2]-t.z);a<i&&(i=a,e=s)}this.runner.reset(e)}render(t,e){this.renderer.info.reset();const i=this.state.phase==="playing";if(i||this.state.phase==="paused"){const s=this.controller.getInterpolated(e,this.renderSnap);this.fpsCamera.update(s,t),this.body.update(s,t),this.updateHud(s),this.fitShadowCamera(s.x,s.y,s.z);const r=this.controller.events;for(let o=0;o<r.length;o++)this.fpsCamera.onEvent(r[o]),this.body.onEvent(r[o]),this.audio.handle(r[o]);r.length=0;const a=Zt((s.speed-Rs*.7)/(Xi-Rs*.7),0,1);this.audio.setWind(i?a:0)}else this.controller.events.length=0,this.updateMenuCamera(t);this.sky.update(t),this.markers.update(this.elapsed,this.checkpoints.active),this.composer?this.composer.render(t):this.renderer.render(this.scene,this.camera)}updateHud(t){this.hud.setTime(this.state.time),this.hud.setSpeed(t.speed),this.hud.setState(t.state,t.sprinting),this.hud.setStats(this.fpsEstimate,this.settings.showStats);const e=Pn.route;let i=0,s=1/0;for(let a=0;a<e.length;a++){const o=e[a].pos,l=(o[0]-t.x)*(o[0]-t.x)+(o[2]-t.z)*(o[2]-t.z);l<s&&(s=l,i=a)}const r=i/Math.max(1,e.length-1);r>this.progress&&(this.progress=r,this.hud.setProgress(r))}fitShadowCamera(t,e,i){const s=this.sun.target;s.position.set(t,e,i),s.updateMatrixWorld(),this.sun.position.set(t+Ss[0]*oa,e+Ss[1]*oa,i+Ss[2]*oa),this.sun.updateMatrixWorld(),this.sun.shadow.camera.updateProjectionMatrix()}updateMenuCamera(t){const e=Pn.menuCamera,i=this.elapsed*.045,s=13;this.camera.position.set(e.pos[0]+Math.cos(i)*s,e.pos[1]+Math.sin(i*.7)*1.6,e.pos[2]+Math.sin(i)*s),this.camera.lookAt(e.target[0],e.target[1],e.target[2]),this.camera.fov!==68&&(this.camera.fov=68,this.camera.updateProjectionMatrix()),this.fitShadowCamera(e.target[0],e.target[1],e.target[2])}onResize=()=>{const t=window.innerWidth,e=window.innerHeight;this.camera.aspect=t/e,this.camera.updateProjectionMatrix();const i=Math.min(window.devicePixelRatio||1,2);this.renderer.setPixelRatio(i),this.renderer.setSize(t,e,!1),this.composer?.setPixelRatio(i),this.composer?.setSize(t,e)};onVisibility=()=>{document.hidden&&this.state.phase==="playing"&&this.pause()};onCanvasPointerDown=()=>{this.state.phase==="playing"&&!this.input.locked&&(this.audio.resume(),this.input.requestLock())};installTestHook(){const t={start:()=>this.startRun(),restartLevel:()=>this.restartLevel(),autopilot:e=>{this.autopilotOn=!!e,e&&((this.state.phase==="menu"||this.state.phase==="finished")&&this.startRun(),this.syncRunnerToPlayer())},snapshot:()=>{const e=this.controller.snapshot;return{x:e.x,y:e.y,z:e.z,vx:e.vx,vy:e.vy,vz:e.vz,yaw:e.yaw,pitch:e.pitch,state:e.state,grounded:e.grounded,speed:e.speed}},state:()=>this.state.phase,time:()=>this.state.time,checkpoint:()=>this.checkpoints.active,finished:()=>this.state.phase==="finished",teleport:(e,i,s,r)=>{this.controller.respawn(e,i,s,r),this.fpsCamera.reset(this.controller.snapshot)},fps:()=>this.fpsEstimate,setTimeScale:e=>{this.timeScale=Zt(e,.1,8)},advance:e=>{if(this.state.phase!=="playing")return this.state.time;const i=Zt(e,0,5),s=Math.floor(i/ei);for(let r=0;r<s&&this.state.phase==="playing";r++)this.fixedStep(r===0);return this.state.time},renderInfo:()=>({drawCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,programs:this.renderer.info.programs?.length??0}),sensitivityBase:gf};window.__rf=t}}function XE(n,t){t.forward=n.forward,t.back=n.back,t.left=n.left,t.right=n.right,t.jump=n.jump,t.jumpPressed=n.jumpPressed,t.sprint=n.sprint,t.slide=n.slide,t.slidePressed=n.slidePressed,t.interact=n.interact,t.interactPressed=n.interactPressed,t.lookX=0,t.lookY=0}function Fo(n){const t=document.getElementById(n);if(t===null)throw new Error(`index.html is missing #${n}`);return t}function Tu(n){const t=document.getElementById("loading");if(t){t.classList.remove("is-hidden"),t.innerHTML="";const e=document.createElement("div");e.className="rf-loading__inner";const i=document.createElement("p");i.className="rf-loading__title",i.textContent="ROOFTOP FLOW";const s=document.createElement("p");s.className="rf-loading__status",s.textContent=n,e.append(i,s),t.append(e)}}function bu(){let n,t,e;try{n=Fo("game-canvas"),t=Fo("hud-root"),e=Fo("menu-root")}catch(s){Tu(s instanceof Error?s.message:String(s));return}let i;try{i=new WE({canvas:n,hudRoot:t,menuRoot:e})}catch(s){console.error("[rooftop-flow] failed to start",s),Tu("This game needs WebGL 2. Try a recent desktop Chrome, Edge or Firefox, and make sure hardware acceleration is enabled.");return}i.start(),requestAnimationFrame(()=>{requestAnimationFrame(()=>{document.getElementById("loading")?.classList.add("is-hidden")})}),window.addEventListener("pagehide",s=>{s.persisted||i.dispose()})}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",bu,{once:!0}):bu();
