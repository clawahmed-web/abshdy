#pragma once
#include "CrossingOpeningChoicePlan.h"
#include "CrossingOpeningHistory.h"
#include "CrossingOpeningRelationships.h"
namespace CrossingOpeningReplay {
// Reconstruct the approved opening only; optional dialogue choices do not advance the scene.
constexpr bool Reachable(int target,unsigned memory){
 if(!CrossingOpeningRelationships::Valid(target,memory))return false;
 int chain[CrossingOpeningHistory::Count]={};
 int count=0;
 for(int s=target;s>=0;s=CrossingOpeningHistory::Nodes[s].parent){
  if(!CrossingOpeningHistory::ValidStage(s)||count>=CrossingOpeningHistory::Count)return false;
  chain[count++]=s;
 }
 if(count==0||chain[count-1]!=0)return false;
 unsigned restored=0;
 for(int i=count-1;i>=0;--i){
  const int s=chain[i];
  const unsigned expected=CrossingOpeningHistory::DialogueAt(s,memory);
  for(int j=0;j<4;++j){
   const unsigned flag=CrossingOpeningRelationships::NextOptional(s,restored);
   if(!flag||!(expected&flag))break;
   restored|=flag;
  }
  if((restored&expected)!=expected||!CrossingOpeningRelationships::Valid(s,restored))return false;
  if(i>0){
   const int next=chain[i-1],choice=CrossingOpeningHistory::Nodes[next].choice;
   if(CrossingOpeningChoicePlan::At(s,choice).destination!=next)return false;
  }
 }
 return restored==memory;
}
}
