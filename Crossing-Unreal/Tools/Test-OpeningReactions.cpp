#include "../Source/Crossing/Public/CrossingOpeningReactions.h"
#include <cassert>
#include <cstdio>
#include <initializer_list>
using namespace CrossingOpeningReactions;
int main(){
 int checks=0;
 for(int s=0;s<12;++s)for(unsigned m=0;m<16;++m)for(Role r:{Role::Other,Role::Traveller,Role::Guard,Role::King,Role::Yamen})for(bool palace:{false,true}){
  const auto mood=Reaction(r,s,m,palace);
  if(!Valid(s,m)||r==Role::Other)assert(mood==Mood::Dormant);
  assert(Offset(mood)>=0&&Offset(mood)<=35);
  ++checks;
 }
 assert(Reaction(Role::Guard,4,5)==Mood::Trusted);
 assert(Reaction(Role::Guard,5,0)==Mood::Wary);
 assert(Reaction(Role::Yamen,6,10)==Mood::Trusted);
 assert(Reaction(Role::Yamen,11,0)==Mood::Wary);
 assert(Reaction(Role::Traveller,2,1)==Mood::Welcoming);
 assert(Reaction(Role::Traveller,2,1,true)==Mood::Dormant);
 assert(Reaction(Role::Traveller,7,5,true)==Mood::Trusted);
 assert(Reaction(Role::Traveller,7,5,false)==Mood::Dormant);
 std::printf("PASS: %d reaction combinations and 8 targeted assertions\n",checks);
}
