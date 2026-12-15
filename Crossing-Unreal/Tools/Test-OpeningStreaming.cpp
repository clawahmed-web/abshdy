#include "../Source/Crossing/Public/CrossingOpeningStreaming.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningStreaming;
int main(){
 int pairs=0;
 for(int a=-1;a<=12;++a)for(int b=-1;b<=12;++b){
  const auto from=ForStage(a),to=ForStage(b);const auto p=Transition(from,to);
  assert(p.allowed==(to!=Cell::Invalid));
  assert(p.load==(p.allowed&&from!=to));
  assert(p.unloadAfterMove==(p.load&&from!=Cell::Invalid));
  if(p.allowed)assert(ResidentBudget(p.load)<=2);
  ++pairs;
 }
 assert(ForStage(0)==ForStage(1));assert(ForStage(2)==ForStage(5));
 assert(ForStage(6)!=ForStage(7));assert(ForStage(8)==Cell::Palace);assert(ForStage(11)==Cell::Prison);
 assert(ResidentBudget(false)==1);assert(PlatformProfile(true).fps==30);assert(PlatformProfile(false).fps==60);
 assert(PlatformProfile(true).texturePoolMB<PlatformProfile(false).texturePoolMB);
 std::printf("PASS: %d stage transition pairs; 9 targeted assertions\n",pairs);
}
