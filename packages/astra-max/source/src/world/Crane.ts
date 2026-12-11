import { DARK, LIGHT, METAL, RED, Scenery, WHITE } from './Scenery'

/** A trussed tower crane behind the playable roofs. */
export function crane(a: Scenery, x: number, y: number, z: number) {
  const paint = 0xf33119
  for (const s of [-1,1]) {
    for (const k of [-1,1]) a.box(x + s, y - 33, z + k, .24, 68, .24, paint)
    for (let i=0;i<18;i++) {
      const h = y - i*3.4, sign = i%2 ? 1 : -1
      a.beam([x-sign,h,z+s],[x+sign,h-3.4,z+s],.16,paint)
      a.beam([x+s,h,z-sign],[x+s,h-3.4,z+sign],.16,paint)
      a.box(x+s, h, z, .18,.18,2.2,paint)
      a.box(x, h, z+s, 2.2,.18,.18,paint)
    }
    a.box(x+9,y+1,z+s*.82,39,.2,.21,paint)
    a.beam([x+1.3*s,y+2,z],[x,y+8,z],.26,RED)
    a.beam([x,y+8,z],[x+9+s*18,y+2.31,z],.091,DARK)
    a.beam([x,y+8,z],[x+8+s*13,y+2.31,z],.064,DARK)
    for (let i=0;i<18;i++) {
      const ax=x-10+i*2.15
      a.beam([ax,y+1,z+s*.82],[ax+1.075,y+2.33,z],.13,paint)
      a.beam([ax+2.15,y+1,z+s*.82],[ax+1.075,y+2.33,z],.13,paint)
    }
  }
  a.box(x+9,y+2.33,z,39,.19,.2,paint)
  a.box(x-8,y+.93,z,4.5,2.41,2.38,METAL)
  a.box(x-8,y+2.22,z,4.8,.26,2.46,WHITE)
  a.box(x+1.62,y+.31,z-.53,2.69,2.6,2.21,WHITE)
  a.box(x+1.77,y+.68,z-.69,2.52,1.35,2.28,DARK)
  a.box(x+18,y+.7,z,.97,.51,.85,LIGHT)
  a.rod(x+18,y-7,z,.061,15,DARK)
  a.box(x+18,y-14.4,z,.53,.92,.47,RED)
}

