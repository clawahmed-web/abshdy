#include "../Source/Crossing/Public/CrossingOpeningEnvironment.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningEnvironment;
int main(){
 int states=0,actions=0;
 for(int stage=-1;stage<=12;++stage)for(unsigned p=0;p<=3;++p)for(unsigned bits=0;bits<8;++bits){State s{p,bool(bits&1),bool(bits&2),bool(bits&4)},r;assert(Decode(Encode(s),stage,r)==Valid(s,stage));if(Valid(s,stage)){assert(Encode(r)==Encode(s));for(int i=0;i<=6;++i){State copy=s;const auto o=static_cast<Object>(i);const auto result=Use(copy,o,stage);assert(Valid(copy,stage));if(!Accessible(o,stage))assert(result==Result::Unavailable&&Encode(copy)==Encode(s));if(result==Result::Collected){assert(Use(copy,o,stage)==Result::Already);}++actions;}}++states;}
 State s;assert(Use(s,Object::Chest,0)==Result::Locked);assert(Use(s,Object::Door,0)==Result::Locked);assert(Use(s,Object::Sun,0)==Result::Progress);assert(Use(s,Object::Star,0)==Result::Reset&&s.progress==0);assert(Use(s,Object::Sun,0)==Result::Progress);assert(Use(s,Object::Moon,0)==Result::Progress);assert(Use(s,Object::Star,0)==Result::Solved);assert(Use(s,Object::Door,0)==Result::Opened);assert(Use(s,Object::Chest,0)==Result::Collected);assert(Use(s,Object::Chest,0)==Result::Already);assert(Use(s,Object::Relic,0)==Result::Unavailable);assert(Use(s,Object::Relic,2)==Result::Collected);assert(Valid(s,9)&&!Valid(s,3));assert(Near(19600)&&!Near(19601)&&!Near(-1));State r;for(auto bad:{"","123","4000","0100","3020","3011","3002","30000","x000"})assert(!Decode(bad,0,r));
 std::printf("PASS: %d save states, %d valid-state interactions, sequence and malformed-data checks\n",states,actions);
}
