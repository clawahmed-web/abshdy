#include "../Source/Crossing/Public/CrossingCivilianPolicy.h"
#include <cassert>
#include <cstdio>
using namespace CrossingCivilianPolicy;
int main(){
 int states=0,paths=0;
 for(int bits=0;bits<64;++bits){bool d=bits&1,p=bits&2,h=bits&4,n=bits&8,g=bits&16,b=bits&32;auto s=Select(d,p,h,n,g,b);assert(s==(d||p?State::Rest:h?State::Wait:n?State::Greet:b?State::Wait:g?State::Routine:State::Rest));++states;}
 for(int count=0;count<=20;++count)for(int complete=0;complete<2;++complete)for(int local=0;local<2;++local){assert(UsePath(complete,count,local)==(complete&&local&&count>=2&&count<=16));++paths;}
 assert(LocalPoint(32400)&&!LocalPoint(32401)&&!LocalPoint(-1));assert(Hold(0)==.1f&&Hold(10)==5.f&&Hold(1)==1.f);assert(Retry(true)>Retry(false));
 std::printf("PASS: %d civilian states, %d path acceptance cases, boundary checks\n",states,paths);
}
