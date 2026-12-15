#pragma once
#include "CrossingOpeningClock.h"
namespace CrossingOpeningWeather {
enum class Region { Farm, Desert, City, Indoors };
enum class Kind { Clear, Mist, Rain, Dust };
constexpr Region ForStage(int s){
 return s==0||s==1||s==3?Region::Farm:s==2?Region::Desert:s==4||s==5?Region::City:Region::Indoors;
}
// Six-hour forecast slots, deterministic per saved absolute minute and region.
constexpr Kind At(Region r,int minute){
 if(!CrossingOpeningClock::Valid(minute)||r==Region::Indoors)return Kind::Clear;
 const unsigned slot=static_cast<unsigned>(minute/360);
 const unsigned roll=(slot*17u+static_cast<unsigned>(r)*13u+7u)%11u;
 if(r==Region::Desert)return roll<4?Kind::Dust:Kind::Clear;
 if(roll<3)return Kind::Rain;
 if(roll<6||CrossingOpeningClock::MinuteOfDay(minute)<360)return Kind::Mist;
 return Kind::Clear;
}
constexpr double Fog(Kind k){return k==Kind::Mist?.035:k==Kind::Dust?.045:k==Kind::Rain?.018:.002;}
constexpr double LightScale(Kind k){return k==Kind::Rain?.60:k==Kind::Dust?.70:k==Kind::Mist?.82:1.0;}
constexpr int RainStreaks(Kind k,bool low){return k==Kind::Rain?(low?20:48):0;}
}
