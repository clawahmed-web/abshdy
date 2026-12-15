#pragma once
// Local greybox waypoints in cm. Each phase lasts six in-game hours.
namespace CrossingOpeningSchedule {
enum class Role { Other, Traveller, Guard, King, Yamen };
enum class Phase { Rest, Morning, Afternoon, Evening };
constexpr int MinuteOfDay(int minute){return ((minute%1440)+1440)%1440;}
constexpr Phase At(int minute){const int h=MinuteOfDay(minute)/60;return h<6?Phase::Rest:h<12?Phase::Morning:h<18?Phase::Afternoon:Phase::Evening;}
constexpr int Waypoint(Role role,Phase phase){
 switch(role){
 case Role::Guard:return phase==Phase::Morning?60:phase==Phase::Afternoon?30:0;
 case Role::Traveller:return phase==Phase::Morning?45:phase==Phase::Afternoon?-45:0;
 case Role::Yamen:return phase==Phase::Morning?30:phase==Phase::Afternoon?-30:0;
 default:return 0;
 }
}
constexpr int Target(Role role,int minute,bool near,int reactionOffset,bool west){
 const int raw=near?reactionOffset:Waypoint(role,At(minute))*(west?-1:1);
 return role==Role::King||role==Role::Other?0:raw>60?60:raw<-60?-60:raw;
}
constexpr bool AvoidPlayer(double beforeSquared,double nextSquared){return nextSquared<65.0*65.0&&nextSquared<beforeSquared;}
}
