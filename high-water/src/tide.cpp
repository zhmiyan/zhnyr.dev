// A Little Higher | the cut and all motion live in the same clock.
// No libc, dynamic allocation, imported trig, simulation history or GPU.
#define API extern "C" __attribute__((visibility("default"),used))
using U=unsigned int;
constexpr int W=1664,H=936;
enum Plate { Earth, Bay, Heels, Mark, Storm, Tide, Ruin, Reef, Hill, Seed, Dawn, Tree, Echo };
struct Cut { float start; Plate id; float overlap; };
// The tail of a shot can overlap the next; handle frames are sampled before 0.
constexpr Cut cuts[] = {
    {0,Earth,1.45f},{7,Bay,0},{13.2f,Heels,0},{17.6f,Mark,0},
    {25.5f,Storm,.75f},{32,Tide,.55f},{43.5f,Ruin,1.95f},
    {54.5f,Reef,1.0f},{65.5f,Hill,.6f},{76,Seed,0},
    {87.5f,Earth,1.7f},{96,Dawn,1.1f},{102.2f,Tree,0},
    {110.6f,Echo,1.35f},{118.6f,Earth,0},{126,Earth,0}
};
inline float sat(float a){return __builtin_fminf(1.f,__builtin_fmaxf(0.f,a));}
inline float ease(float a){a=sat(a);return a*a*(3.f-2.f*a);}
inline float S(float a,float b,float x){return ease((x-a)/(b-a));}
inline float lerp(float a,float b,float t){return a+(b-a)*t;}
API int duration(){return 126;}
API int shot(float t){int i=0; while(i<14 && t>=cuts[i+1].start) ++i; return i;}
API int plate(int i){return cuts[i].id;}
API int year(float t){return t<25.5f?2027:t<54.5f?2050:t<87.5f?2100:2200;}
API float dissolve(float t){int i=shot(t); float d=cuts[i].overlap,b=cuts[i+1].start;return d?S(b-d,b,t):0;}
#include "lens.h"
#include "currents.h"
#include "gate.h"
