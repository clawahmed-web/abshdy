#pragma once
#include <array>
#include <string_view>
namespace CrossingOpeningSettings {
struct Prefs { int quality,volume,arabic,touch,sensitivity,rain,muted; };
constexpr Prefs Defaults(bool mobile){return {mobile?0:2,4,0,mobile?1:0,1,1,0};}
constexpr int Count=7;
constexpr int Max(int field,bool mobile){return field==0?(mobile?1:2):field==1?4:field==4?2:1;}
constexpr int Clamp(int v,int max){return v<0?0:v>max?max:v;}
constexpr int Value(Prefs p,int f){return f==0?p.quality:f==1?p.volume:f==2?p.arabic:f==3?p.touch:f==4?p.sensitivity:f==5?p.rain:f==6?p.muted:0;}
constexpr Prefs Set(Prefs p,int f,int v,bool mobile){v=Clamp(v,Max(f,mobile));switch(f){case 0:p.quality=v;break;case 1:p.volume=v;break;case 2:p.arabic=v;break;case 3:p.touch=v;break;case 4:p.sensitivity=v;break;case 5:p.rain=v;break;case 6:p.muted=v;break;}return p;}
constexpr Prefs Cycle(Prefs p,int f,int d,bool mobile){if(f<0||f>=Count||!d)return p;const int n=Max(f,mobile)+1;return Set(p,f,(Value(p,f)+n+(d>0?1:-1))%n,mobile);}
constexpr std::array<char,10> Encode(Prefs p){std::array<char,10> s{};s[0]='1';s[1]=':';for(int i=0;i<Count;++i)s[i+2]=static_cast<char>('0'+Value(p,i));return s;}
constexpr bool Decode(std::string_view s,Prefs& out,bool mobile){if(s.size()!=9||s[0]!='1'||s[1]!=':')return false;Prefs p=Defaults(mobile);for(int i=0;i<Count;++i){const int v=s[i+2]-'0';if(v<0||v>Max(i,false))return false;p=Set(p,i,v,mobile);}out=p;return true;}
constexpr float Volume(Prefs p){return p.muted?0.f:p.volume*.25f;}
constexpr float Look(Prefs p){return p.sensitivity==0?.6f:p.sensitivity==2?1.5f:1.f;}
}
