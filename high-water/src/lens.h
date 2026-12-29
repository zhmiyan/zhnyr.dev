// Inverse film gate. Evaluate the deformation on a lattice, then sample the
// original paint through that field. Positions use fractions of a 16:9 plate.
constexpr float aspect=16.f/9.f;
inline float sq(float a){return a*a;}
inline float fract(float x){return x-__builtin_floorf(x);}
inline float absf(float x){return __builtin_fabsf(x);}
inline float sn(float x){
    float a=fract(x*.159154943f+.5f)*2-1;
    float y=4*a*(1-absf(a));
    return y*(.775f+.225f*absf(y));
}
inline float bell(float x,float y,float X,float Y,float rx,float ry){
    return sq(sat(1-sq((x-X)/rx)-sq((y-Y)/ry)));
}
inline float peak(float t,float at,float d){return sq(sat(1-sq((t-at)/d)));}
struct Field { float u,v,light; };
struct Lens {
    int i; Plate id;
    float t,s,q,cx,cy,z,wind,breath,stroke,flash,quiet,theta;
    Lens(int index,float time,bool still):i(index), id(cuts[i].id) {
        s=time-cuts[i].start;
        float progress=s/(cuts[i+1].start-cuts[i].start);
        q=still?.44f:lerp(progress,ease(progress),.35f);
        t=still?1.9f:s; quiet=still?0:1;
        wind=sn(1.85f*t)+.45f*sn(3.1f*t+.8f);
        breath=sn(t*2.17f);
        stroke=S(1.35f,2.6f,t)+.09f*peak(t,2.47f,.36f);
        flash=(peak(t,1.82f,.46f)+.48f*peak(t,4.53f,.69f))*quiet;
        cx=cy=.5f; z=1; theta=0;
        switch(id){
            case Earth:
                if(i==0){ // arc in from the poster, dive through a cloud bank
                    cx=.727f-.207f*q;cy=.485f-.036f*q;z=.422f+.34f*q+1.49f*q*q*q;
                    theta=-.18f+.29f*q;
                }else if(i==10){
                    cx=.69f-.131f*q;cy=.43f+.19f*q;z=.368f+.08f*q+.61f*q*q;
                    theta=-.22f+.38f*q;
                }else{
                    cx=.5f;cy=.385f;z=.124f+.342f*sq(1-q);theta=.12f*q;
                } break;
            case Bay: z=1.053f+.17f*q;cx=.516f-.07f*q;cy=.483f+.051f*q;break;
            case Heels: z=1.225f-.13f*q;cx=.551f-.04f*q;cy=.57f-.044f*q;break;
            case Mark: z=1.07f+.175f*q;cy=.495f-.064f*q;cx=.492f+.042f*q;break;
            case Storm: z=1.266f-.17f*q+.012f*flash;cx=.553f-.079f*q;cy=.554f-.039f*q+.005f*sn(6*t)+.002f*sn(13*t);break;
            case Tide: z=1.376f-.30f*q;cx=.615f-.092f*q;cy=.467f+.044f*q;break;
            case Ruin: z=1.065f+.188f*q;cx=.495f+.038f*q;cy=.482f+.103f*q;break;
            case Reef: z=1.212f+.078f*q;cx=.459f+.115f*q;cy=.561f-.147f*q+.009f*sn(t*.84f);break;
            case Hill: z=1.075f+.208f*q;cx=.483f+.116f*q;cy=.522f-.046f*q;break;
            case Seed: z=1.28f-.18f*q;cx=.503f+.013f*q;cy=.586f-.113f*q;break;
            case Dawn: z=1.26f-.19f*q;cx=.57f-.09f*q;cy=.457f+.065f*q;break;
            case Tree: z=1.50f-.44f*q;cx=.534f-.05f*q;cy=.355f+.162f*ease(q);break;
            case Echo: z=1.052f+.127f*q;cx=.511f+.046f*q;cy=.507f-.054f*q;break;
        }
    }
    Field orbit(float a,float b) const {
        float x=(a-cx)*aspect/z, y=(b-cy)/z;
        float rr=x*x+y*y, depth=__builtin_sqrtf(sat(1-rr));
        // Rotate the visible half of a painted sphere. Ease the arc into its
        // limb so the hidden hemisphere never has to be invented by stretching.
        float edge=S(0,.45f,depth);
        float u=x+theta*edge*(depth-.5f*x*theta),v=y+.128f*theta*depth*edge;
        float r=__builtin_sqrtf(rr),d=absf(r-1);
        float sun=sat(.26f+.62f*x-.66f*y);
        float halo=(.29f+sun*1.14f)*(17/(1+260*d*d)+33/(1+28000*d*d));
        float lit=halo+2.6f*sun;
        return {(.5f+.473f*u/aspect)*W,(.5f+.473f*v)*H,lit};
    }
    Field point(float a,float b) const {
        if(id==Earth)return orbit(a,b);
        float x=cx+(a-.5f)/z, y=cy+(b-.5f)/z;
        float u=x,v=y, l=0, water=0, sky=0, leaves=0;
        float par=(q-.5f)*.041f;
        switch(id){
        case Bay:{
            sky=S(.494f,.30f,y)*S(.29f,.57f,x);
            float boat=bell(x,y,.74f,.645f,.119f,.071f);
            water=S(.51f,.576f,y)*S(.455f,.57f,x+.12f*(y-.5f))*(1-S(.77f,.934f,x)*S(.67f,.91f,y))*(1-boat);
            v+=.0051f*sn(2.6f*t)*boat;u+=boat*(.006f*sn(1.2f*t)+par*.4f);
            leaves=S(.40f,.18f,x)*S(.42f,.20f,y)+S(.75f,.965f,x)*S(.65f,1,y);
            break;}
        case Heels:{
            // A tiny guilty wobble, with the toes planted.
            float tip=bell(x,y,.565f,.48f,.142f,.39f);
            v+=(.03f*peak(t,1.14f,1.35f)-.011f*peak(t,3.33f,.69f)+.004f*breath)*tip;
            u+=.007f*wind*tip;
            u+=S(.79f,.96f,x)*(.015f*sn(5*y+t*2.6f)+.008f*wind);
            l=7*sn(x*13+y*6+t)*S(.32f,.92f,x);break;}
        case Mark:{
            // Hand bears down, makes the line and lifts. Breathing moves the
            // shoulder much more than the crown in contact with the pencil.
            float hand=S(.257f,.148f,y)*S(.652f,.52f,x);
            float kid=bell(x,y,.493f,.62f,.205f,.55f);
            u+=hand*(.028f*(1-stroke)+.004f*sn(2*t))+.0024f*kid*breath;
            v+=hand*(.021f*(1-S(.1f,1.65f,t))+.013f*S(3.1f,4.5f,t))+.007f*kid*breath;
            float curtain=S(.73f,.846f,x)*S(.82f,.29f,y);
            u+=curtain*(.014f*wind+.013f*sn(8*y+2.14f*t));
            v+=.008f*sn(10*x+t*2)*curtain;
            water=S(.81f,.88f,x)*S(.52f,.594f,y)*S(.739f,.65f,y);
            l=5.6f*sn(8*x+6*y+t*1.5f);break;}
        case Storm:{
            sky=S(.557f,.274f,y);leaves=S(.435f,.25f,x)*S(.66f,.25f,y);
            float sea=S(.557f,.74f,y)*S(.257f,.54f,x);
            float w=x*23+y*12+t*3.37f;
            u+=sea*(.013f*sn(w)+.011f*sn(w*.58f+y*7));
            v+=sea*(.020f*sn(w+1)+.008f*sn(47*y+4.2f*t));
            u+=.034f*sky*sn(1.32f*t+3*y);
            l=flash*(23+94*bell(x,y,.66f,.372f,.77f,.61f))+sea*9*sn(2*w);
            water=sea*.8f;break;}
        case Tide:{
            float hand=bell(x,y,.702f,.47f,.151f,.26f);
            float body=bell(x,y,.33f,.49f,.335f,.84f);
            u+=hand*(.026f*stroke-.011f+.002f*sn(9*t))+body*(par*.57f+.003f*breath);
            v+=hand*.004f*sn(t*2.f)+body*(.011f*S(4.4f,7,t)+.007f*breath);
            water=S(.79f,.903f,x)*S(.33f,.41f,y);break;}
        case Ruin:
            water=S(.54f,.815f,y);u-=par*S(.685f,.979f,y);
            l=4.4f*sn(t*.95f+6*x)*y;break;
        case Reef:{
            float floor=S(.57f,.978f,y);
            float drift=sn(28*x+11*y+t*1.86f)+.4f*sn(62*y+2.05f*t);
            v+=.0025f*drift;u+=.0017f*sn(35*y+1.63f*t)+floor*(.006f*sn(t*1.8f+x*24)+par*1.36f);
            float sunray=sn(32*x+12*y+wind*.73f)+.73f*sn(65*x+23*y+t*.88f)+.43f*sn(117*x+39*y+t);
            float net=sn(35*x+18*y+2.56f*t+drift)+sn(56*y+21*x-1.58f*t);
            l=9.6f*sunray*(1-y*.61f)+17*sq(sat(.97f-absf(net)*1.37f))*(.33f+floor);
            water=S(.242f,0,y)*1.43f;break;}
        case Hill:{
            sky=S(.391f,.216f,y)*S(.671f,.52f,x);
            water=S(.55f,.32f,x)*S(.352f,.418f,y)*S(.745f,.593f,y);
            float kid=bell(x,y,.706f,.462f,.086f,.142f), nan=bell(x,y,.82f,.449f,.111f,.195f);
            u+=kid*(.012f*S(4,5.63f,t)-.005f*breath)+nan*(.01f*S(6.3f,8,t)-.002f*wind);
            v+=kid*(.013f*peak(t,5.4f,1.66f)+.004f*breath)+.006f*nan*sn(t*1.86f);
            u+=S(.64f,.864f,x)*par*.46f;leaves=S(.66f,.41f,x)*S(.7f,.88f,y);break;}
        case Seed:{
            float stem=S(.627f,.06f,y)*S(.352f,.14f,absf(x-.525f));
            u+=stem*(.024f*wind+.01f*sn(17*y+2*t));
            v+=stem*(.013f*sn(17*x+2.32f*t)+.006f*wind);
            float old=bell(x,y,.305f,.612f,.315f,.255f),young=bell(x,y,.689f,.702f,.253f,.237f);
            float press=S(.2f,2,t)-.56f*S(3,4.7f,t),pat=peak(t,3.8f,1.18f)+.56f*peak(t,5.8f,.7f);
            u+=.019f*young*pat-.021f*old*press;
            v-=.021f*old*press+.022f*young*pat;
            l=6.4f*sn(9*x+6*y+t*1.94f)+stem*7*wind;break;}
        case Dawn:
            sky=S(.355f,0,y);water=S(.36f,.56f,y)*S(.44f,.72f,x)*S(.87f,.69f,y)*.62f;
            leaves=S(.51f,.18f,x)*S(.60f,.95f,y);break;
        case Tree:
            leaves=S(.61f,.31f,y);water=S(.68f,.78f,x)*S(.534f,.625f,y)*S(.765f,.716f,y);
            u-=par*S(.75f,.93f,y)*.65f;break;
        case Echo:{
            float girl=bell(x,y,.277f,.31f,.24f,.39f),boy=bell(x,y,.67f,.523f,.161f,.369f);
            float lift=peak(t,2.18f,1.5f)-.25f*S(4,6,t),laugh=sn(12*t)*peak(t,4,1.55f);
            float book=bell(x,y,.633f,.235f,.244f,.136f);
            v+=girl*(.0095f*breath+.007f*laugh)+boy*(.019f*lift+.006f*breath)+book*(.014f*lift+.018f*(1-S(.5f,1.73f,t)));
            u+=.007f*girl*wind+.0045f*boy*breath+.006f*book*sn(t*2);
            leaves=bell(x,y,.454f,.03f,.175f,.26f);break;}
        default:break;
        }
        // Two travelling interference fields: horizontal ripples, broken sun,
        // passing shadow from the tree, and depth-dependent wind shear.
        if(water>0){
            float f=sn(x*43+94*y-t*3.46f)+sn(155*y-18*x+t*2.68f);
            u+=water*.0019f*sn(y*76+t*2.72f);
            v+=water*(.0027f*f+.0017f*sn(39*y-6*x+2*t));
            l+=water*(f*5+33*sq(sat(f-.9f)));
        }
        if(sky>0){u+=sky*par*1.36f;v+=sky*.005f*sn(7*x+.8f*t);}
        if(leaves>0){
            float strength=id==Storm?2.8f:1;
            u+=leaves*(par*.95f+strength*(.0047f*wind+.004f*sn(22*y+12*x+2.46f*t)));
            v+=leaves*strength*(.0031f*sn(x*28+t*2)+.0021f*sn(38*x+23*y-2.16f*t));
        }
        if(id==Tree||id==Echo||id==Seed||id==Heels){
            float d=sn(23*x+14*y+t)+.8f*sn(37*y-45*x+1.35f*t)+.64f*sn(21*x-25*y-t*1.72f);
            l+=(21*S(.21f,1.8f,d)-7)*(.5f+.46f*y);
        }
        return {u*W,v*H,l-8*(sq(1-2*a)+sq(1-2*b))};
    }
};
