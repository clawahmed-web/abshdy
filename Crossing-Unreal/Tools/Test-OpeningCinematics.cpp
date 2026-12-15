#include "../Source/Crossing/Public/CrossingOpeningCinematics.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningCinematics;
int main(){
 int samples=0;
 for(int s=0;s<12;++s){
  assert(ValidStage(s));const auto& shot=Shots[s];
  assert(shot.seconds>=2.f&&shot.seconds<=4.f);
  assert(Progress(-1.f,shot.seconds)==0.f&&Progress(shot.seconds,shot.seconds)==1.f);
  float last=0.f;
  for(int i=0;i<=240;++i){
   const float p=Progress(i/60.f,shot.seconds);
   const float e=Ease(p);
   assert(e>=last&&e>=0.f&&e<=1.f);last=e;
   const float back=Blend(shot.startBack,shot.endBack,p);
   const float side=Blend(shot.startSide,shot.endSide,p);
   assert(back>=100.f&&back<=350.f&&side>=-120.f&&side<=120.f);
   assert(Finished(i/60.f,shot.seconds)==(p==1.f));
   ++samples;
  }
 }
 assert(!ValidStage(-1)&&!ValidStage(12));
 for(int m=0;m<2;++m)for(int c=0;c<2;++c)for(int r=0;r<2;++r)assert(CanAdvance(m,c,r)==(!m&&!c&&r));
 std::printf("PASS: %d camera samples, 8 input gate combinations, 12 shot profiles\n",samples);
}
