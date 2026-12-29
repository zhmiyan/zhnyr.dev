// Evaluate particles and articulated silhouettes at absolute time. A seek
// produces exactly the same school of fish, gust, or wingbeat as playback.
struct Sprite { float kind,x,y,size,angle,phase,alpha,tint; };
static Sprite instances[2048];
static int number;
API Sprite* sprites(){return instances;}
API int count(){return number;}
inline void put(int type,float x,float y,float r,float angle,float phase,float alpha,float tint){
    if(x<-.16f||x>1.16f||y<-.15f||y>1.15f||alpha<.006f||number>=2048)return;
    instances[number++]={float(type),x,y,r,angle,phase,sat(alpha),tint};
}
inline float roll(U i){
    i=(i^61u)^(i>>16);i+=i<<3;i^=i>>4;i*=0x27d4eb2dU;i^=i>>15;
    return (i>>8)*(1.f/16777216.f);
}
void creatures(const Lens& c){
    number=0; const float t=c.t; Plate id=c.id;
    if(id==Earth){
        for(int i=0;i<1060;++i){
            float depth=roll(i+401),x=fract(roll(3520+i)-t*.0019f*(1+depth)),y=roll(i+82);
            if(sq((x-c.cx)*aspect)+sq(y-c.cy)<sq(c.z*1.013f))continue;
            float opacity=(.28f+.15f*sn(1.8f*t+83*i))*depth+.31f*depth*depth;
            put(0,x,y,.28f+1.33f*sq(depth)*depth,0,0,opacity,roll(2108+i));
        }
        return;
    }
    if(id==Storm){
        for(int i=0;i<1250;++i){
            float d=roll(i+91),rate=1.26f+1.81f*d;
            float y=roll(i)+t*rate,x=roll(18+i)-t*rate*.479f;
            put(1,fract(x),fract(y),9+d*d*54,-.85f+.085f*c.wind,0,.09f+.34f*d,0);
        }
        for(int i=0;i<78;++i){
            float age=fract(roll(i)+t*.97f),x=roll(224+i)*.34f+.366f-.11f*age;
            put(2,x,.82f+.11f*roll(i+71)-.25f*sn(3.14f*age),1.2f+2*roll(i+21),0,0,.65f*(1-age),.7f);
        }
        return;
    }
    if(id==Bay||id==Hill||id==Dawn||id==Tree){
        // Short, unsynchronised beats broken by glides. Two birds peel away.
        float span=id==Hill?10.5f:id==Bay?6.2f:id==Tree?8.f:6.2f;
        for(int k=0;k<14;++k){
            float j=roll(41+k),leader=t/span;
            float x=1.055f-leader*.765f+j*.32f;
            float y=.215f+absf(j-.4f)*.21f+.055f*sn(k*29)+.079f*sn(3.9f*leader+.22f*k);
            if(k>11)y-=.158f*S(.4f,.99f,leader);
            if(id==Hill)x=.59f-leader*.82f+.22f*j;
            if(id==Tree){x=.73f+x*.19f;y=.54f+.23f*y;}
            float beat=sn(t*(9+roll(k)*4)+k)*S(-.41f,.15f,sn(t*2.2f+k));
            put(3,x,y,(6+9*roll(56+k))*(id==Tree?.62f:1),.08f*sn(t*2+k),beat,.86f,j);
        }
    }
    if(id==Reef){
        for(int k=0;k<61;++k){
            float far=k<43?1.f:0.f;
            float d=roll(k+7),u=t/11.f;
            float x=far?-.23f+.43f*d+u*1.07f:1.2f+.37f*d-1.68f*u;
            float y=(far?.33f:.57f)+.086f*sn(d*4+u*5.52f+k*.08f)+.119f*(roll(k+64)-.5f)+.02f*sn(t*2+k);
            float flex=sn(t*(8+3*d)+k*31);
            float fade=far?.55f:.91f;
            if(far){
                float px=(x-.5f)/c.z+c.cx;
                fade*=1-.84f*(S(.021f,.007f,absf(px-.62f))+S(.026f,.011f,absf(px-.73f)));
            }
            put(4,x,y,(far?15:42)*(1+roll(691+k)*.8f)*(far?1:-1),.17f*sn(u*6.2f+d*5),flex,fade,d);
        }
        for(int k=0;k<55;++k){
            float d=roll(371+k);
            put(5,.18f+.59f*roll(k+456)+.01f*sn(3*t+k),fract(roll(k+420)-t*(.06f+.164f*d)),1.5f+d*4.7f,0,0,.14f+d*.42f,.25f);
        }
    }
    if(id==Tree||id==Echo||id==Hill||id==Seed||id==Bay){
        int n=id==Tree?32:id==Echo?14:6;
        for(int k=0;k<n;++k){
            float d=roll(k+318),p=t*(1.8f+1.2f*d)+k*7;
            float y=fract(roll(k+414)+t*(.085f+.13f*d))+.012f*sn(p*2);
            float x=fract(roll(k+88)-.061f*t+.033f*sn(p));
            if(id==Echo&&x>.16f&&x<.81f&&y<.72f)continue;
            put(6,x,y,7+19*d*d,1+sn(p+1.9f),sn(2.6f*p),.47f+.5f*d,roll(k+5));
        }
    }
    // Floating particulate and darting glints on the water.
    for(int i=0;i<(id==Reef?312:105);++i){
        float d=roll(i+91),x=fract(roll(i)-(.003f+.019f*d)*t+.016f*sn(i*.4f+1.1f*t));
        float y=fract(roll(i+790)-t*d*(id==Reef?.067f:.021f)+.016f*sn(t*.9f+4*i));
        float alpha=(.19f+.21f*sn(i+2.31f*t))*d+.08f;
        if(id==Tide||id==Ruin)alpha*=.52f;
        put(2,x,y,.48f+3.54f*d*d,0,0,alpha,roll(i+502));
    }
    if(id==Bay||id==Ruin||id==Dawn||id==Hill||id==Mark){
        for(int i=0;i<175;++i){
            float p=sn(t*(3+roll(i)*5)+i*9),x=roll(i+45),y=roll(52+i);
            if(id==Bay){x=.49f+.445f*x; y=.54f+.273f*y;}
            if(id==Dawn){x=.686f+.255f*x;y=.473f+.17f*y;}
            if(id==Hill){x=.05f+.376f*x;y=.42f+.135f*y;}
            if(id==Mark){x=.82f+.165f*x;y=.56f+.12f*y;}
            if(id==Ruin){x=.225f+.55f*x;y=.59f+.35f*y;}
            put(7,(x-c.cx)*c.z+.5f,(y-c.cy+.002f*p)*c.z+.5f,2+roll(i)*11,0,0,.89f*S(.795f,1,p),0);
        }
    }
}
