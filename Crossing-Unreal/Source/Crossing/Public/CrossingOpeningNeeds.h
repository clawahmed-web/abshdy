#pragma once
#include <array>
#include <string>
#include <string_view>
namespace CrossingOpeningNeeds {
struct State { int hunger=10,fatigue=10,stress=10,restroom=0,crossings=0,drinkStage=0,due=0; };
constexpr int Clamp(int n){return n<0?0:n>100?100:n;}
constexpr int Dimension(int stage){return stage==0||stage==1||stage==3?0:stage>=2&&stage<=11?1:-1;}
constexpr bool Valid(const State& s){return s.hunger>=0&&s.hunger<=100&&s.fatigue>=0&&s.fatigue<=100&&s.stress>=0&&s.stress<=100&&s.restroom>=0&&s.restroom<=100&&s.crossings>=0&&s.crossings<=10000&&s.drinkStage>=0&&s.drinkStage<=2&&s.due>=0&&s.due<=10002&&(!s.due||(s.drinkStage&&s.due>s.crossings&&s.due-s.crossings<=2));}
constexpr bool ValidOpening(const State& s,int stage){return Valid(s)&&Dimension(stage)>=0&&s.crossings==Dimension(stage)&&(!s.drinkStage||(s.due==2&&!(s.drinkStage==2&&(stage==0||stage==3))))&&s.restroom==0;}
constexpr State Legacy(int stage){State s;s.crossings=Dimension(stage)==1?1:0;return s;}
constexpr bool Drink(State& s,int stage){if(!ValidOpening(s,stage)||(stage!=0&&stage!=1)||s.drinkStage)return false;s.drinkStage=stage+1;s.due=s.crossings+2;s.stress=Clamp(s.stress-5);return true;}
// The dimension IDs are supplied by the caller, not numerical stage IDs.
constexpr bool Cross(State& s,int from,int to){if(!Valid(s)||from<0||to<0||from==to||s.crossings>=10000)return false;++s.crossings;s.stress=Clamp(s.stress+12);if(s.due&&s.crossings>=s.due){s.restroom=Clamp(s.restroom+65);s.due=0;}return true;}
constexpr void Elapse(State& s,int oldMinute,int newMinute){if(oldMinute<0||newMinute<oldMinute)return;const int hours=newMinute/60-oldMinute/60;const int bounded=hours>100?100:hours;s.hunger=Clamp(s.hunger+3*bounded);s.fatigue=Clamp(s.fatigue+2*bounded);}
constexpr void Enter(State& s,int stage,unsigned memory){if(stage==5)s.stress=Clamp(s.stress+20);if(stage==4&&(memory&1u))s.stress=Clamp(s.stress-8);if(stage==6&&(memory&8u))s.stress=Clamp(s.stress-5);}
constexpr bool Rest(State& s){if(s.fatigue<15&&s.stress<15)return false;s.fatigue=Clamp(s.fatigue-20);s.stress=Clamp(s.stress-15);s.hunger=Clamp(s.hunger+3);return true;}
constexpr int Regen(const State& s){return s.hunger>=75||s.fatigue>=75||s.stress>=75||s.restroom>=65?2:5;}
inline std::string Encode(const State& s){return std::to_string(s.hunger)+","+std::to_string(s.fatigue)+","+std::to_string(s.stress)+","+std::to_string(s.restroom)+","+std::to_string(s.crossings)+","+std::to_string(s.drinkStage)+","+std::to_string(s.due);}
inline bool Decode(std::string_view raw,State& out){std::array<int,7> a{};unsigned i=0;int n=0,digits=0;for(char c:raw){if(c==','){if(!digits||i>=6)return false;a[i++]=n;n=0;digits=0;continue;}if(c<'0'||c>'9'||digits>=5||(digits&&n==0))return false;n=n*10+(c-'0');++digits;}if(i!=6||!digits)return false;a[6]=n;State s{a[0],a[1],a[2],a[3],a[4],a[5],a[6]};if(!Valid(s))return false;out=s;return true;}
}
