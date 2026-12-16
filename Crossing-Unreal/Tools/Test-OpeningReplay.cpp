#include "CrossingOpeningReplay.h"
#include <cassert>
#include <iostream>
int main(){
 unsigned accepted=0,rejected=0;
 for(int s=-1;s<=12;++s)for(unsigned m=0;m<32;++m){
  const bool expected=CrossingOpeningRelationships::Valid(s,m);
  const bool actual=CrossingOpeningReplay::Reachable(s,m);
  assert(actual==expected);
  if(actual)++accepted;else ++rejected;
 }
 assert(accepted==37&&rejected==411);
 std::cout<<accepted<<" reachable checkpoints, "<<rejected<<" rejected combinations\n";
}
