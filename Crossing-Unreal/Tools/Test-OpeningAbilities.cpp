#include "../Source/Crossing/Public/CrossingOpeningAbilities.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningAbilities;
int main(){int count=0;
 for(int s=-1;s<=12;++s)for(unsigned m=0;m<16;++m)for(int e=-1;e<=101;++e){
  const bool ok=Valid(s,m,e);assert(ok==(s>=0&&s<=11&&(m&~Allowed(s))==0&&e>=0&&e<=100));
  if(CanActivate(s,m,e,false)){assert(ok&&Unlocked(s)&&e>=Cost(m));assert(e-Cost(m)>=0);}
  assert(!CanActivate(s,m,e,true));++count;
 }
 assert(!Unlocked(0)&&!Unlocked(1)&&!Unlocked(3)&&Unlocked(2));
 assert(Complete(2,0)==1&&Complete(4,1)==3&&Complete(7,3)==11);
 assert(Valid(8,11,100)&&!Valid(6,11,100)&&!Valid(7,5,100));
 assert(CanStart(2,0,800)&&!CanStart(2,1,800)&&!CanStart(2,0,200));
 assert(Check(1,260)==Result::Success&&Check(0,260)==Result::Failed&&Check(1,261)==Result::Running);
 assert(Cost(0)==30&&Cost(1)==25&&Cost(3)==20&&Duration(3)==12.f);
 assert(GuardRecognition(4,2,false)&&GuardRecognition(4,0,true)&&!GuardRecognition(5,1,true));
 assert(Recover(95,10)==100&&Recover(10,2)==12&&Recover(10,-2)==10);
 std::printf("PASS: %d stage/mask/energy combinations and targeted ability checks\n",count);
}
