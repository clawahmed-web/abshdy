#include "../Source/Crossing/Public/CrossingOpeningHistory.h"
#include <cassert>
#include <cstdio>
#include <string>
using namespace CrossingOpeningHistory;
int main(){int states=0,consequences=0;
 for(int s=-1;s<=12;++s)for(int n=-1;n<=12;++n){const auto v=State(s,n);if(!ValidStage(s)||!ValidStage(n))assert(v==Status::Hidden);else{assert((v==Status::Current)==(s==n));assert((v==Status::Current||v==Status::Visited)==Visited(s,n));if(v==Status::Available)assert(Next(s,Nodes[n].choice)==n);if(v==Status::Alternative)assert(Visited(s,Nodes[n].parent)&&Nodes[n].parent!=s);}++states;}
 for(int s=1;s<Count;++s){assert(Nodes[s].parent<s);assert(Next(Nodes[s].parent,Nodes[s].choice)==s);assert(Visited(s,0));}
 for(int s=0;s<Count;++s)for(unsigned m=0;m<16;++m)for(unsigned t=0;t<16;++t){assert(CourtRecognition(s,m,t)==((s==7||s==8)&&(m&4u)!=0&&(t&2u)!=0));assert(YamenPrepared(s,m,t)==((s==10||s==11)&&(m&8u)!=0&&(t&4u)!=0));assert((DialogueAt(s,m)&~m)==0);assert((TrialAt(s,t)&~t)==0);++consequences;}
 const char* oldRoutes[]={"0","0,1","0,1,2","0,3","0,1,2,4","0,1,2,5","0,1,2,5,6","0,1,2,4,7","0,1,2,4,7,8","0,1,2,4,7,9","0,1,2,5,6,10","0,1,2,5,6,11"};
 for(int s=0;s<Count;++s){std::string route;for(int n=s;n>=0;n=Nodes[n].parent)route=route.empty()?std::to_string(n):std::to_string(n)+","+route;assert(route==oldRoutes[s]);}
 assert(State(7,6)==Status::Hidden&&State(7,5)==Status::Alternative);assert(State(2,4)==Status::Available);assert(Next(8,0)==-1);assert(DialogueAt(6,15)==10&&TrialAt(7,15)==8);
 std::printf("PASS: %d node states, %d consequence combinations, 11 graph edges, 12 legacy routes\n",states,consequences);
}
