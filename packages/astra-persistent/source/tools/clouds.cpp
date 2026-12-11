// Optional offline texture generator. The game ships the baked WebP and needs only Node.
// c++ -std=c++17 -O3 -ffast-math -fopenmp tools/clouds.cpp -o /tmp/clouds
// /tmp/clouds | ffmpeg -loglevel error -y -i - -quality 95 src/render/sky.webp
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <random>
#include <vector>

using namespace std;
struct Vec {
    float x,y,z;
    Vec operator*(float t) const {return {x*t,y*t,z*t};}
    Vec operator+(Vec b) const {return {x+b.x,y+b.y,z+b.z};}
};
const int W=6144, H=1024, N=128;
float values[N*N*N];
inline float lerp(float a,float b,float t){return a+(b-a)*t;}
inline float sat(float x){return min(1.f,max(0.f,x));}
inline float cubic(float x){return x*x*(3-2*x);}
inline float smooth(float a,float b,float t){return cubic(sat((t-a)/(b-a)));}
inline float noise(Vec p){
    const int ix=floorf(p.x), iy=floorf(p.y), iz=floorf(p.z);
    const float fx=cubic(p.x-ix), fy=cubic(p.y-iy), fz=cubic(p.z-iz);
    const int x=ix&127, y=(iy&127)*128, z=(iz&127)*128*128;
    const int a=(ix+1)&127, b=((iy+1)&127)*128, c=((iz+1)&127)*128*128;
    return lerp(lerp(lerp(values[z+y+x],values[z+y+a],fx),lerp(values[z+b+x],values[z+b+a],fx),fy),
                lerp(lerp(values[c+y+x],values[c+y+a],fx),lerp(values[c+b+x],values[c+b+a],fx),fy),fz);
}

float cloud(Vec p,int detail=7) {
    const float r2 = p.x*p.x+p.z*p.z;
    const float y = p.y + .00075f*r2;
    if (r2<13 || y<1 || y>4.5f) return 0;
    const float zone = smooth(15,77,r2);
    float field = .54f*noise({p.x*.37f,1.3f,p.z*.37f}) + .36f*zone - .53f;
    field -= max(y-1.42f,0.f)*.195f;
    field -= max(1.34f-y,0.f)*.81f;
    if (field<-.25f) return 0;
    float weight=.43f;
    Vec q = p*1.14f;
    for(int i=0;i<detail;i++){
        field += weight*(noise(q)-.50f);
        if (field<-weight*.76f) return 0;
        weight *= .515f;
        q = Vec{q.z+q.x*.19f,q.y-q.z*.14f,q.y*.16f-q.x}*2.08f;
    }
    return sat(field*6)*smooth(1,1.27f,y)*smooth(3.9f,2.4f,y);
}

Vec radiance(float azimuth, float v) {
    const float h=sqrtf(max(0.f,1.f-v*v));
    const Vec eye={h*sinf(azimuth),v,-h*cosf(azimuth)};
    const Vec sun={-.516f,.803f,-.35f};
    const float light=sat(eye.x*sun.x+eye.y*sun.y+eye.z*sun.z);
    const float f=powf(sat(v*1.65f),.61f);
    Vec sky={lerp(116,12,f),lerp(216,130,f),lerp(255,235,f)};
    sky=sky+Vec{70,42,18}*expf(-v*10)+Vec{98,50,24}*powf(light,6);
    // Filaments above the lower, optically dense cloud layer.
    const Vec w = eye*(3.f/(v+.1f));
    float high = noise({w.x*.32f,w.z*.49f,6.2f});
    high += .41f*noise({w.x*.39f,w.z*1.83f,1.3f})+.21f*noise({w.x*.82f,w.z*3.47f,1.3f});
    high += .1f*noise({w.x*1.66f,w.z*5.f,1.3f})+.05f*noise({w.x*3.f,w.z*9.f,1.3f});
    const float wisps = smooth(.97f,1.64f,high)*.42f;
    sky=sky*(1-wisps)+Vec{255,255,255}*wisps;
    float transmission=1;
    Vec sum={};
    const float step=.035f;
    for(float t=max(3.55f,.96f/(v+.045f));t<min(55.f,4.2f/(v+.0001f));){
        const Vec p=eye*t;
        if(p.y+.00075f*t*t>4.3f) break;
        const float d=cloud(p);
        if(d>0){
            float shadow=0;
            float ds=.077f;
            Vec s=p;
            for(int j=0;j<7;j++){
                s=s+sun*ds;
                shadow+=cloud(s,4)*ds;
                ds*=1.53f;
            }
            const float direct=expf(-3.85f*shadow);
            const float height=sat((p.y-1.15f)*.92f);
            const float scatter = .56f*direct+.25f*height+.19f*expf(-.75f*shadow);
            Vec color={lerp(151,290,scatter),lerp(193,279,scatter),lerp(221,274,scatter)};
            const float haze=1.f-expf(-.024f*t);
            color=color*(1-haze)+sky*haze*.54f+Vec{252,255,255}*(.46f*haze);
            float absorb=1-expf(-d*step*8.9f);
            sum=sum+color*(absorb*transmission);
            transmission*=(1-absorb);
            if(transmission<.002f)break;
            t+=step;
        }else t+=step*1.87f;
    }
    return sum+sky*transmission;
}

int main(){
    mt19937 gen(4588);
    for(auto &value:values)value=gen()/float(gen.max());
    vector<uint8_t> rgb(W*H*3);
    #pragma omp parallel for schedule(dynamic,2)
    for(int y=0;y<H;y++) for(int x=0;x<W;x++){
        Vec c=radiance((x+.5f)*6.2831853f/W-3.14159265f,1.f-(y+.5f)/H);
        int i=(y*W+x)*3;
        for(float b:{c.x,c.y,c.z}) rgb[i++]=uint8_t(max(0.f,min(255.f,b+.5f)));
    }
    printf("P6\n%d %d\n255\n",W,H);
    fwrite(rgb.data(),1,rgb.size(),stdout);
}
