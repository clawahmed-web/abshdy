#pragma once
namespace CrossingOpeningMap {
struct Point { double x; double y; };
struct Region { const char* name; Point anchor; };
inline constexpr Region Regions[]={{"Farm",{0,0}},{"Canal",{1035,0}},{"Desert",{4700,-100}},{"City gate",{6170,0}},{"Royal court",{8890,0}},{"Prison",{10820,120}}};
constexpr int RegionCount=6;
constexpr int Current(int s){return s==0||s==3?0:s==1?1:s==2?2:s==4||s==5?3:s==7||s==8||s==9?4:s==6||s==10||s==11?5:-1;}
constexpr unsigned Discovered(int s){
 const int r=Current(s);
 if(r<0)return 0;
 if(r<=3)return (1u<<(r+1))-1u;
 return 15u|(1u<<r);
}
constexpr bool Known(int s,int r){return r>=0&&r<RegionCount&&(Discovered(s)&(1u<<r))!=0;}
constexpr int Objective(int s){return s==0||s==1?1:s==2?2:s==4||s==5?3:s==7?4:s==6?5:-1;}
constexpr bool CanPin(int s,int r){return r>=0&&r<RegionCount&&(r==Objective(s)||(Known(s,r)&&r==Current(s)));}
constexpr double Clamp(double v,double lo,double hi){return v<lo?lo:v>hi?hi:v;}
constexpr Point Project(Point p,Point center,double halfX,double halfY){
 if(!(halfX>0&&halfY>0))return {.5,.5};
 return {Clamp(.5+(p.x-center.x)/(2*halfX),0,1),Clamp(.5-(p.y-center.y)/(2*halfY),0,1)};
}
}
