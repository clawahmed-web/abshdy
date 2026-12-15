#include "../Source/Crossing/Public/CrossingOpeningDialogue.h"
#include <cassert>
#include <cstdio>
#include <cstring>
using namespace CrossingOpeningDialogue;
int main(){
 int selections=0,frames=0;
 for(int s=-1;s<=12;++s)for(unsigned m=0;m<16;++m){const int i=Select(s,m);if(s<0||s>11)assert(i==-1);else assert(i>=0&&i<16);++selections;}
 for(int i=0;i<16;++i){const auto& l=Lines[i];assert(*l.key&&*l.speaker&&*l.en&&*l.ar&&l.seconds>0);for(int j=0;j<i;++j)assert(std::strcmp(l.key,Lines[j].key)!=0);for(int n=-1;n<=600;++n){const float t=n/60.f;const float jaw=Jaw(t,l.seconds,true);assert(jaw>=0&&jaw<=1);if(t<0||t>=l.seconds)assert(jaw==0);assert(Jaw(t,l.seconds,false)==0);++frames;}}
 assert(Select(2,1)==12);assert(Select(4,5)==13);assert(Select(6,2)==14);assert(Select(6,10)==15);assert(Select(7,5)==7);
 std::printf("PASS: %d selections, %d jaw frames, 16 bilingual records\n",selections,frames);
}
