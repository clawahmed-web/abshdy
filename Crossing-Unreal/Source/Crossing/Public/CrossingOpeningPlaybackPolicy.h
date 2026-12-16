#pragma once
namespace CrossingOpeningPlaybackPolicy {
constexpr float Clamp(float Value,float Min,float Max){return Value<Min?Min:Value>Max?Max:Value;}
constexpr float Rate(int State,float Speed){
 // Provisional in-place gait calibration in cm/s, not measured foot contact.
 if(!(Speed>=0.f))return 1.f;
 if(State==1)return Clamp(Speed/140.f,.55f,1.6f);
 if(State==2)return Clamp(Speed/380.f,.65f,1.6f);
 return 1.f;
}
constexpr float BlendSeconds(int State){
 switch(State){
 case 3:case 5:case 10:case 11:return .08f;
 case 4:case 6:case 7:case 8:case 9:return .12f;
 default:return .18f;
 }
}
}
