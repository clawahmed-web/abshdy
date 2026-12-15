#include "../Source/Crossing/Public/CrossingOpeningWeather.h"
#include <cassert>
#include <cstdio>
#include <initializer_list>
using namespace CrossingOpeningWeather;
int main(){
 int cases=0;bool rain=false,mist=false,dust=false,clear=false;
 for(int s=0;s<12;++s)for(int m=480;m<480+1440*30;++m){
  const auto r=ForStage(s);const auto w=At(r,m);
  assert(w==At(r,m));assert(Fog(w)>=0&&Fog(w)<=.05);
  assert(LightScale(w)>0&&LightScale(w)<=1);
  assert(RainStreaks(w,false)<=48&&RainStreaks(w,true)<=20);
  if(r==Region::Indoors)assert(w==Kind::Clear);
  if(r==Region::Desert)assert(w==Kind::Clear||w==Kind::Dust);
  if(w==Kind::Rain){rain=true;assert(RainStreaks(w,false)==48&&RainStreaks(w,true)==20);}
  else assert(RainStreaks(w,false)==0);
  mist|=w==Kind::Mist;dust|=w==Kind::Dust;clear|=w==Kind::Clear;
  ++cases;
 }
 assert(rain&&mist&&dust&&clear);
 assert(At(Region::Farm,479)==Kind::Clear);
 assert(At(Region::City,100000001)==Kind::Clear);
 std::printf("PASS: %d stage-minute cases; all four weather kinds observed\n",cases);
}
