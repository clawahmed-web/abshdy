#include "../Source/Crossing/Public/CrossingOpeningSchedule.h"
#include <cassert>
#include <cstdio>
#include <initializer_list>
using namespace CrossingOpeningSchedule;
int main(){
 int count=0;
 for(int minute=0;minute<1440;++minute)for(Role role:{Role::Other,Role::Traveller,Role::Guard,Role::King,Role::Yamen})for(bool near:{false,true})for(bool west:{false,true})for(int shift:{-35,0,35}){
  const int target=Target(role,minute,near,shift,west);
  assert(target>=-60&&target<=60);
  assert(target==Target(role,minute+1440,near,shift,west));
  if(role==Role::Other||role==Role::King)assert(target==0);
  else if(near)assert(target==shift);
  else assert(target==Waypoint(role,At(minute))*(west?-1:1));
  ++count;
 }
 assert(At(-1)==Phase::Evening);assert(At(360)==Phase::Morning);
 assert(At(720)==Phase::Afternoon);assert(At(1080)==Phase::Evening);assert(At(1440)==Phase::Rest);
 assert(AvoidPlayer(5000,4000));assert(!AvoidPlayer(4000,5000));assert(!AvoidPlayer(6000,5000));
 std::printf("PASS: %d schedule combinations and 8 targeted checks\n",count);
}
