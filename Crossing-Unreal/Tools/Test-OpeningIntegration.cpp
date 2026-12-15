#include "../Source/Crossing/Public/CrossingOpeningHistory.h"
#include "../Source/Crossing/Public/CrossingOpeningNeeds.h"
#include "../Source/Crossing/Public/CrossingOpeningInventory.h"
#include "../Source/Crossing/Public/CrossingOpeningEnvironment.h"
#include "../Source/Crossing/Public/CrossingOpeningStreaming.h"
#include <cassert>
#include <cstdio>
namespace H=CrossingOpeningHistory;
namespace N=CrossingOpeningNeeds;
namespace I=CrossingOpeningInventory;
namespace E=CrossingOpeningEnvironment;
namespace S=CrossingOpeningStreaming;
void Checkpoint(int stage,N::State& needs,I::State& inventory,E::State& env){
 N::State n;I::State i;E::State e;
 assert(N::Decode(N::Encode(needs),n));
 assert(I::Decode(I::Encode(inventory),i));
 assert(E::Decode(E::Encode(env),stage,e));
 assert(N::ValidOpening(n,stage));assert(I::ValidOpening(i,stage,n.drinkStage!=0));
 needs=n;inventory=i;env=e;
}
int main(){int saves=0,paths=0;
 for(int end:{3,8,9,10,11})for(int options=0;options<16;++options){
  N::State needs;I::State inventory;E::State env;int stage=0;
  if(options&1){assert(N::Drink(needs,0));assert(I::Consume(inventory,I::Water));}
  if(options&2){for(auto rune:{E::Object::Sun,E::Object::Moon,E::Object::Star})E::Use(env,rune,stage);assert(E::Use(env,E::Object::Door,stage)==E::Result::Opened);assert(E::Use(env,E::Object::Chest,stage)==E::Result::Collected);}
  if(options&4)assert(I::DiscoverSecret(inventory,0,5));
  while(true){
   if(options&8){I::DiscoverNear(inventory,stage,0);if(stage==2){assert(I::DiscoverSecret(inventory,stage,6));assert(E::Use(env,E::Object::Relic,stage)==E::Result::Collected);}}
   Checkpoint(stage,needs,inventory,env);++saves;
   if(stage==end)break;
   int next=-1;for(int choice=0;choice<2;++choice){int candidate=H::Next(stage,choice);if(H::Visited(end,candidate)){next=candidate;break;}}
   assert(next>=0);const auto plan=S::Transition(S::ForStage(stage),S::ForStage(next));assert(plan.allowed);
   const int from=N::Dimension(stage),to=N::Dimension(next);assert(N::Cross(needs,from,to)==(from!=to));stage=next;
  }
  assert(needs.crossings==N::Dimension(end));assert(needs.restroom==0);
  assert(!(options&1)||needs.due==2);assert(env.chest==bool(options&2));assert(env.relic==bool((options&8)&&end!=3));++paths;
 }
 std::printf("PASS: %d complete route variants, %d combined policy checkpoint roundtrips\n",paths,saves);
}
