#include "../Source/Crossing/Public/CrossingOpeningInventory.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningInventory;
int main(){int cases=0;for(int s=0;s<12;++s)for(unsigned f=0;f<128;++f){State a;for(int i=0;i<7;++i)if(f&(1u<<i))assert(Discover(a,i));State b;assert(Decode(Encode(a),b)&&Encode(a)==Encode(b));assert(ValidOpening(b,s,false)==((f&~AllowedFound(s))==0));++cases;}State a;assert(!DiscoverSecret(a,2,5)&&DiscoverSecret(a,0,5)&&!DiscoverSecret(a,1,5));assert(!DiscoverSecret(a,0,6)&&DiscoverSecret(a,2,6));assert(ValidOpening(a,2,false)&&!ValidOpening(a,1,false));assert(Available(a)==Initial);State b;assert(!Decode("7,0,128",b));assert(Decode("7,0,0",b)&&ValidOpening(b,0,false));std::printf("PASS: %d discovery route/codec cases and targeted checks\n",cases);}
