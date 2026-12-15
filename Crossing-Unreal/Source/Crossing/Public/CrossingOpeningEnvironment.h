#pragma once
#include <string>
#include <string_view>
namespace CrossingOpeningEnvironment {
enum class Object { Sun, Moon, Star, Door, Chest, Relic, Invalid };
enum class Result { Unavailable, Reset, Progress, Solved, Locked, Opened, Already, Collected };
struct State { unsigned progress=0; bool door=false,chest=false,relic=false; };
constexpr bool Farm(int stage){return stage==0||stage==1;}
constexpr bool Valid(const State& s,int stage){return stage>=0&&stage<=11&&s.progress<=3&&(!s.door||s.progress==3)&&(!s.chest||s.door)&&(!s.relic||(!Farm(stage)&&stage!=3));}
constexpr bool Accessible(Object o,int stage){return o==Object::Relic?stage==2:o>=Object::Sun&&o<=Object::Chest&&Farm(stage);}
constexpr bool Near(double squared){return squared>=0&&squared<=140.0*140.0;}
constexpr Result Use(State& s,Object o,int stage){
 if(!Valid(s,stage)||!Accessible(o,stage))return Result::Unavailable;
 if(o<=Object::Star){if(s.progress==3)return Result::Already;const auto step=static_cast<unsigned>(o);if(step!=s.progress){s.progress=step==0?1:0;return Result::Reset;}++s.progress;return s.progress==3?Result::Solved:Result::Progress;}
 if(o==Object::Door){if(s.door)return Result::Already;if(s.progress!=3)return Result::Locked;s.door=true;return Result::Opened;}
 if(o==Object::Chest){if(!s.door)return Result::Locked;if(s.chest)return Result::Already;s.chest=true;return Result::Collected;}
 if(s.relic)return Result::Already;
 s.relic=true;return Result::Collected;
}
inline std::string Encode(const State& s){return {char('0'+s.progress),char('0'+s.door),char('0'+s.chest),char('0'+s.relic)};}
inline bool Decode(std::string_view raw,int stage,State& out){if(raw.size()!=4||raw[0]<'0'||raw[0]>'3')return false;for(int i=1;i<4;++i)if(raw[i]!='0'&&raw[i]!='1')return false;State s{static_cast<unsigned>(raw[0]-'0'),raw[1]=='1',raw[2]=='1',raw[3]=='1'};if(!Valid(s,stage))return false;out=s;return true;}
}
