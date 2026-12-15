#include "../Source/Crossing/Public/CrossingOpeningRelationships.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningRelationships;
int main(){int valid=0,invalid=0,unlocks=0;for(int s=0;s<12;++s)for(unsigned m=0;m<16;++m){if(!Valid(s,m)){++invalid;continue;}++valid;auto b=NextOptional(s,m);if(b){assert(!(b&m));assert(Valid(s,m|b));++unlocks;}assert(TravellerTrust(s,m)>=-100&&TravellerTrust(s,m)<=100);assert(YamenTrust(s,m)>=-100&&YamenTrust(s,m)<=100);assert(Reputation(s,m)>=-100&&Reputation(s,m)<=100);}assert(NextOptional(4,0)==0);assert(NextOptional(4,1)==4);assert(NextOptional(6,0)==2);assert(NextOptional(6,2)==8);assert(NextOptional(6,10)==0);assert(!Valid(4,4));assert(!Valid(6,8));assert(TravellerTrust(4,1)>TravellerTrust(5,1));assert(YamenTrust(10,10)>YamenTrust(11,10));std::printf("PASS: %d valid, %d invalid, %d unlock states\n",valid,invalid,unlocks);}
