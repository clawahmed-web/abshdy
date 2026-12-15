#pragma once
// Engine-independent, provisional opening demo balance. Stage IDs match ECrossingOpeningStage.
namespace CrossingOpeningRelationships {
constexpr unsigned TravellerQuestion=1, YamenQuestion=2, CityIntroduction=4, YamenPromise=8;
constexpr bool CityPath(int s){return s==4||s==7||s==8||s==9;}
constexpr bool PrisonPath(int s){return s==6||s==10||s==11;}
constexpr bool ArrestPath(int s){return s==5||PrisonPath(s);}
constexpr unsigned Allowed(int s){return (s==2||CityPath(s)||ArrestPath(s)?TravellerQuestion:0u)|(CityPath(s)?CityIntroduction:0u)|(PrisonPath(s)?YamenQuestion|YamenPromise:0u);}
constexpr bool Valid(int s,unsigned m){return s>=0&&s<=11&&(m&~Allowed(s))==0&&(!(m&CityIntroduction)||(m&TravellerQuestion))&&(!(m&YamenPromise)||(m&YamenQuestion));}
constexpr int TravellerTrust(int s,unsigned m){return (CityPath(s)?30:ArrestPath(s)?-40:0)+(m&TravellerQuestion?10:0)+(m&CityIntroduction?10:0);}
constexpr int YamenTrust(int s,unsigned m){return (s==10?30:s==11?-15:0)+(m&YamenQuestion?10:0)+(m&YamenPromise?15:0);}
constexpr int Reputation(int s,unsigned m){return (CityPath(s)?20:ArrestPath(s)?-30:0)+(s==8?25:0)+(m&CityIntroduction?5:0);}
constexpr unsigned NextOptional(int s,unsigned m){return s==2&&!(m&TravellerQuestion)?TravellerQuestion:s==4&&TravellerTrust(s,m)>=40&&!(m&CityIntroduction)?CityIntroduction:s==6&&!(m&YamenQuestion)?YamenQuestion:s==6&&YamenTrust(s,m)>=10&&!(m&YamenPromise)?YamenPromise:0u;}
}
