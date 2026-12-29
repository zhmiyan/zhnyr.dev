// Small fixed memory budget even while two eras overlap. Packed little-endian RGBA.
static U src[2][W*H],dst[W*H];
API U* input(int slot){return src[slot&1];}
inline U sample(const U *p,float u,float v){
    float a=__builtin_fminf(W-1.01f,__builtin_fmaxf(0.f,u));
    float b=__builtin_fminf(H-1.01f,__builtin_fmaxf(0.f,v));
    U x=U(a), y=U(b),fx=U((a-x)*256),fy=U((b-y)*256);
    p+=x+W*y;
    constexpr U rb=0xff00ff,g=0xff00;
    U top=((((p[0]&rb)*(256-fx)+(p[1]&rb)*fx)>>8)&rb)|
          ((((p[0]&g)*(256-fx)+(p[1]&g)*fx)>>8)&g);
    U bot=((((p[W]&rb)*(256-fx)+(p[W+1]&rb)*fx)>>8)&rb)|
          ((((p[W]&g)*(256-fx)+(p[W+1]&g)*fx)>>8)&g);
    return ((((top&rb)*(256-fy)+(bot&rb)*fy)>>8)&rb)|
           ((((top&g)*(256-fy)+(bot&g)*fy)>>8)&g);
}
inline U clamp8(int a){return a<0?0u:(a>255?255u:U(a));}
inline U light(U p,int k,bool space){
    int red=space?k/3:k,green=space?k*3/4:k;
    return 0xff000000 | clamp8(int(p&255)+red) | (clamp8(int((p>>8)&255)+green)<<8) | (clamp8(int(p>>16)+k)<<16);
}
constexpr int step=6;
static Field rows[2][W/step+3];
API U* paint(int i,float time,int w,int h,int slot,int still){
    if(w<1||h<1||w>W||h>H||i<0||i>14)return nullptr;
    Lens c(i,time,still); creatures(c);
    const bool space=c.id==Earth;
    const U *base=input(slot);
    constexpr float inv=1.f/step;
    float sx=float(step)/w,sy=float(step)/h;
    int nx=(w+step-1)/step,ny=(h+step-1)/step;
    for(int j=0;j<=ny;++j){
        Field *lo=rows[j&1], *hi=rows[1-(j&1)];
        for(int k=0;k<=nx;++k)lo[k]=c.point(k*sx,j*sy);
        if(!j)continue;
        for(int r=0;r<step;++r){
            int y=(j-1)*step+r;
            if(y>=h)break;
            U *out=dst+w*y;
            float f=r*inv;
            float a=lerp(hi[0].u,lo[0].u,f),b=lerp(hi[0].v,lo[0].v,f),l=lerp(hi[0].light,lo[0].light,f);
            for(int k=1;k<=nx;++k){
                float A=lerp(hi[k].u,lo[k].u,f),B=lerp(hi[k].v,lo[k].v,f),L=lerp(hi[k].light,lo[k].light,f);
                float da=(A-a)*inv,db=(B-b)*inv,dl=(L-l)*inv;
                int end=k*step<w?k*step:w;
                for(int x=(k-1)*step;x<end;++x){
                    out[x]=light(sample(base,a,b),int(l),space);
                    a+=da;b+=db;l+=dl;
                }
                a=A;b=B;l=L;
            }
        }
    }
    return dst;
}
