#include "CrossingOpeningPlaybackPolicy.h"
#include <cassert>
#include <iostream>
#include <limits>
int main(){
 using namespace CrossingOpeningPlaybackPolicy;
 unsigned checks=0;
 for(int state=-1;state<=12;++state){
  float previous=0.f;
  for(int speed=0;speed<=1200;++speed){
   const float rate=Rate(state,float(speed));
   assert(rate>=.55f&&rate<=1.6f&&rate>=previous);
   if(state!=1&&state!=2)assert(rate==1.f);
   previous=rate;++checks;
  }
  assert(Rate(state,-10.f)==1.f);
  assert(Rate(state,std::numeric_limits<float>::quiet_NaN())==1.f);
  assert(BlendSeconds(state)>=.08f&&BlendSeconds(state)<=.18f);
  checks+=3;
 }
 assert(Rate(1,140.f)==1.f&&Rate(2,380.f)==1.f);
 assert(BlendSeconds(3)<BlendSeconds(1));
 checks+=3;
 std::cout<<checks<<" playback checks passed\n";
}
