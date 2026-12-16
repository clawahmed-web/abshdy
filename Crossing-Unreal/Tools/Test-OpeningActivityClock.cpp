#include "CrossingOpeningActivityClock.h"
#include <cassert>
#include <iostream>
#include <limits>
int main(){
 using namespace CrossingOpeningActivityClock;
 unsigned cases=0;
 for(int a=0;a<=160;++a)for(int b=0;b<=200;++b){
  const float remaining=a*.125f,dt=b*.125f;
  const auto s=Advance(remaining,dt);
  assert(s.remaining==(dt<remaining?remaining-dt:0.f));
  assert(s.recoverySeconds==(dt>remaining?dt-remaining:0.f));
  assert(s.expired==(remaining>0.f&&dt>=remaining));
  ++cases;
 }
 const auto invalid=Advance(3.f,std::numeric_limits<float>::quiet_NaN());
 assert(invalid.remaining==3.f&&invalid.recoverySeconds==0.f&&!invalid.expired);
 std::cout<<cases<<" activity clock cases passed\n";
}
