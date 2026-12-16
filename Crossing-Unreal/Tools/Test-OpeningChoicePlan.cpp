#include "CrossingOpeningChoicePlan.h"
#include "CrossingOpeningHistory.h"
#include "CrossingOpeningRelationships.h"
#include <cassert>
#include <iostream>
#include <string>
int main(){
 using namespace CrossingOpeningChoicePlan;
 unsigned valid=0,transitions=0,pending=0,finished=0;
 for(int s=0;s<12;++s){
  if(Pending(s))++pending;
  if(Finished(s))++finished;
  for(unsigned m=0;m<16;++m){
   if(!CrossingOpeningRelationships::Valid(s,m))continue;
   ++valid;
   for(int i=0;i<2;++i){
    const auto ch=At(s,i);
    assert((ch.destination==Invalid)==std::string(ch.en).empty());
    assert((ch.destination==Invalid)==std::string(ch.ar).empty());
    if(ch.destination>=0){
     assert(ch.destination==CrossingOpeningHistory::Next(s,i));
     assert(CrossingOpeningRelationships::Valid(ch.destination,m));
     ++transitions;
    }
    if(ch.destination==Restart)assert(i==0&&(Pending(s)||Finished(s)));
   }
  }
 }
 assert(finished==1&&pending==4);
 assert(At(-1,0).destination==Invalid&&At(12,0).destination==Invalid&&At(0,2).destination==Invalid);
 std::cout<<valid<<" valid relationship states, "<<transitions<<" legal transitions checked\n";
}
