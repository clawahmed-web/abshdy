#pragma once
#include <string>
#include <string_view>
namespace CrossingOpeningInventory {
// Stable item bits, with a separate spent mask so discoveries cannot refill consumed items.
constexpr unsigned Water=1, Bread=2, Phone=4, Ration=8, Token=16, Note=32, Medal=64, ParkourBadge=128;
constexpr unsigned Initial=Water|Bread|Phone, All=255;
struct State { unsigned owned=Initial,spent=0,found=0; };
constexpr unsigned Available(const State& s){return s.owned&~s.spent;}
constexpr bool Has(const State& s,unsigned item){return (Available(s)&item)==item;}
constexpr unsigned DiscoveryReward(int i){return i==1?Ration:i==2?Token:i==4?Note:0u;}
constexpr unsigned Rewards(unsigned found){unsigned r=0;for(int i=0;i<5;++i)if(found&(1u<<i))r|=DiscoveryReward(i);return r;}
constexpr bool Valid(const State& s){return (s.owned&~All)==0&&(s.owned&Initial)==Initial&&(s.spent&~(Water|Bread|Ration))==0&&(s.spent&~s.owned)==0&&(s.found&~127u)==0&&(s.owned&(Ration|Token|Note))==Rewards(s.found);}
constexpr bool Consume(State& s,unsigned item){if((item!=Water&&item!=Bread&&item!=Ration)||!Has(s,item))return false;s.spent|=item;return true;}
constexpr bool Discover(State& s,int i){if(i<0||i>=7||(s.found&(1u<<i)))return false;s.found|=1u<<i;s.owned|=DiscoveryReward(i);return true;}
constexpr int Landmark(int stage){return stage==0||stage==1?0:stage==2?1:stage==4||stage==5?2:stage==7?3:stage==6?4:-1;}
constexpr bool DiscoverNear(State& s,int stage,double distance){return distance>=0&&distance<=180&&Discover(s,Landmark(stage));}
constexpr unsigned AllowedFound(int stage){return stage==0||stage==1||stage==3?33u:stage==2?99u:stage==4||stage==5?103u:stage==6||stage==10||stage==11?119u:stage==7||stage==8||stage==9?111u:0u;}
constexpr bool DiscoverSecret(State& s,int stage,int id){return ((id==5&&(stage==0||stage==1))||(id==6&&stage==2))&&Discover(s,id);}
constexpr bool ValidOpening(const State& s,int stage,bool drank){return stage>=0&&stage<=11&&Valid(s)&&((s.spent&Water)!=0)==drank&&(s.found&~AllowedFound(stage))==0;}
constexpr State Legacy(bool drank){State s;if(drank)s.spent|=Water;return s;}
inline std::string Encode(const State& s){return std::to_string(s.owned)+","+std::to_string(s.spent)+","+std::to_string(s.found);}
inline bool Decode(std::string_view raw,State& out){unsigned a[3]={},i=0,n=0,d=0;for(char c:raw){if(c==','){if(!d||i>=2)return false;a[i++]=n;n=0;d=0;continue;}if(c<'0'||c>'9'||d>=3||(d&&n==0))return false;n=n*10+unsigned(c-'0');++d;}if(i!=2||!d)return false;a[2]=n;State s{a[0],a[1],a[2]};if(!Valid(s))return false;out=s;return true;}
struct Battle { int player=100,opponent=80,round=0; };
constexpr bool Finished(const Battle& b){return b.player<=0||b.opponent<=0||b.round>=12;}
constexpr bool Won(const Battle& b){return b.opponent<=0&&b.player>0;}
constexpr bool HeavyNext(const Battle& b){return b.round%3==1;}
constexpr bool Turn(Battle& b,bool guard){if(Finished(b))return false;const bool heavy=HeavyNext(b);++b.round;if(!guard)b.opponent-=20;if(b.opponent>0)b.player-=guard?(heavy?8:3):(heavy?90:15);return true;}
struct Parkour { int next=0; bool airborne=false; };
constexpr bool Land(Parkour& p,bool falling,double distance,double height){if(p.next>=3)return false;if(falling){p.airborne=true;return false;}const bool was=p.airborne;p.airborne=false;if(!was||distance<0||distance>85||height<15||height>100)return false;++p.next;return true;}
}
