#include "../Source/Crossing/Public/CrossingOpeningSettings.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningSettings;
int main(){int cases=0;
 for(int mobile=0;mobile<2;++mobile)for(int q=0;q<3;++q)for(int v=0;v<5;++v)for(int bits=0;bits<16;++bits)for(int l=0;l<3;++l){
  Prefs p{q,v,bits&1,(bits>>1)&1,l,(bits>>2)&1,(bits>>3)&1},r=Defaults(mobile);
  const auto s=Encode(p);assert(Decode(s.data(),r,mobile));
  for(int f=0;f<Count;++f){assert(Value(r,f)==Clamp(Value(p,f),Max(f,mobile)));assert(Value(Cycle(Cycle(r,f,1,mobile),f,-1,mobile),f)==Value(r,f));}
  assert(Volume(r)>=0&&Volume(r)<=1);assert(Look(r)>=.6f&&Look(r)<=1.5f);++cases;
 }
 Prefs p=Defaults(false);assert(!Decode("2:2401110",p,false));assert(!Decode("1:9401110",p,false));assert(!Decode("1:240111",p,false));assert(!Decode("1:24011x0",p,false));assert(Value(p,0)==2);
 std::printf("PASS: %d preference roundtrips and cycle checks; malformed input rejected\n",cases);
}
