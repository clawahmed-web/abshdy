#include "CrossingOpeningClipPolicy.h"
#include <cassert>
#include <iostream>
int main(){
 using namespace CrossingOpeningClipPolicy;
 int cases=0;
 for(unsigned mask=0;mask<(1u<<Count);++mask){
  for(int state=-1;state<=Count;++state){
   int expected=Missing;
   if(state>=0&&state<Count){
    if(mask&(1u<<state))expected=state;
    else if(state==2&&(mask&2u))expected=1;
    else if(mask&1u)expected=0;
   }
   const int actual=Choose(state,mask);
   assert(actual==expected);
   assert(actual==Missing||Has(mask,actual));
   ++cases;
  }
 }
 for(int i=-1;i<=Count;++i)assert(Loop(i)==(i==0||i==1||i==2||i==4||i==9));
 std::cout<<cases<<" clip selection cases passed; 14 loop checks passed\n";
}
