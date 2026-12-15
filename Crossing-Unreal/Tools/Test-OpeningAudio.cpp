#include "../Source/Crossing/Public/CrossingOpeningAudio.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningAudio;
int main(){
 int cases=0;
 for(int s=0;s<12;++s)for(unsigned m=0;m<16;++m)for(int t=480;t<480+1440*30;t+=15){
  const auto a=Select(s,t,m,false),b=Select(s,t,m,true);
  assert(b.bed==Bed::None&&b.weather==Weather::None&&b.score==Score::None);
  if(!CrossingOpeningRelationships::Valid(s,m))assert(a.bed==Bed::None&&a.weather==Weather::None&&a.score==Score::None);
  else{
   assert(a.bed!=Bed::None&&a.score!=Score::None);
   assert(Gain(a.bed)+Gain(a.weather)+Gain(a.score)<=1.f);
   if(CrossingOpeningWeather::ForStage(s)==CrossingOpeningWeather::Region::Indoors)assert(a.weather==Weather::None);
  }
  ++cases;
 }
 assert(Select(0,480,0,false).bed==Bed::FarmDay);
 assert(Select(0,1200,0,false).bed==Bed::FarmNight);
 assert(Select(1,480,0,false).bed==Bed::Canal);
 assert(Select(5,480,0,false).score==Score::Tension);
 assert(Select(6,480,10,false).score==Score::Trust);
 assert(Select(7,480,0,false).score==Score::Royal);
 assert(Select(4,480,5,false).score==Score::Trust);
 assert(Select(0,479,0,false).bed==Bed::None);
 std::printf("PASS: %d audio mixes and mute checks; 8 targeted assertions\n",cases);
}
