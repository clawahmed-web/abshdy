#pragma once
#include <cmath>
namespace CrossingOpeningActivityClock {
struct Step { float remaining; float recoverySeconds; bool expired; };
inline Step Advance(float remaining,float seconds){
 if(!std::isfinite(remaining)||remaining<0.f)remaining=0.f;
 if(!std::isfinite(seconds)||seconds<=0.f)return {remaining,0.f,false};
 if(remaining<=0.f)return {0.f,seconds,false};
 if(seconds>=remaining)return {0.f,seconds-remaining,true};
 return {remaining-seconds,0.f,false};
}
}
