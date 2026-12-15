#pragma once
#include "CrossingOpeningRelationships.h"
namespace CrossingOpeningReactions {
using namespace CrossingOpeningRelationships;
enum class Role { Other, Traveller, Guard, King, Yamen };
enum class Mood { Dormant, Neutral, Welcoming, Wary, Trusted };
constexpr Mood Reaction(Role r,int s,unsigned m,bool palaceTraveller=false){
 if(!Valid(s,m))return Mood::Dormant;
 switch(r){
 case Role::Traveller:
  if(palaceTraveller){if(s!=7&&s!=8&&s!=9)return Mood::Dormant;}
  else if(s!=2)return Mood::Dormant;
  return TravellerTrust(s,m)>=40?Mood::Trusted:TravellerTrust(s,m)>=10?Mood::Welcoming:Mood::Neutral;
 case Role::Guard:
  if(s!=4&&s!=5)return Mood::Dormant;
  return Reputation(s,m)<0?Mood::Wary:Reputation(s,m)>=25?Mood::Trusted:Mood::Welcoming;
 case Role::King:
  return s==7?Mood::Neutral:s==8?Mood::Welcoming:Mood::Dormant;
 case Role::Yamen:
  if(!PrisonPath(s))return Mood::Dormant;
  return YamenTrust(s,m)>=25?Mood::Trusted:YamenTrust(s,m)<0?Mood::Wary:YamenTrust(s,m)>=10?Mood::Welcoming:Mood::Neutral;
 default:return Mood::Dormant;
 }
}
// Only small authored lateral shifts; not navigation or combat AI.
constexpr int Offset(Mood m){return m==Mood::Wary?35:m==Mood::Welcoming?15:m==Mood::Trusted?25:0;}
}
