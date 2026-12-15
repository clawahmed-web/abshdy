#pragma once
#include "CrossingOpeningRelationships.h"
// Pure derived journal: no new save fields and no changes to approved story branches.
namespace CrossingOpeningQuests {
using namespace CrossingOpeningRelationships;
enum class Status { Locked, Active, Done, Missed };
enum class Event { None, CityWelcome, PersonalWelcome, Arrest, YamenMeeting, YamenTrust, CourtAudience, RoyalRecognition };
constexpr bool Terminal(int s){return s==3||s>=8;}
constexpr Status OptionalStatus(int s,unsigned m,unsigned flag){
 if(!Valid(s,m))return Status::Locked;
 if(m&flag)return Status::Done;
 if(NextOptional(s,m)==flag)return Status::Active;
 switch(flag){
 case TravellerQuestion:return s==2?Status::Locked:(CityPath(s)||ArrestPath(s)?Status::Missed:Status::Locked);
 case CityIntroduction:return CityPath(s)?Status::Missed:Status::Locked;
 case YamenQuestion:case YamenPromise:return PrisonPath(s)&&s!=6?Status::Missed:Status::Locked;
 default:return Status::Locked;
 }
}
constexpr Event CurrentEvent(int s,unsigned m){
 if(!Valid(s,m))return Event::None;
 switch(s){
 case 4:return Reputation(s,m)>=25?Event::PersonalWelcome:Event::CityWelcome;
 case 5:return Event::Arrest;
 case 6:return YamenTrust(s,m)>=25?Event::YamenTrust:Event::YamenMeeting;
 case 7:return Event::CourtAudience;
 case 8:return Event::RoyalRecognition;
 default:return Event::None;
 }
}
}
