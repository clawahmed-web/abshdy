#include "../Source/Crossing/Public/CrossingOpeningMap.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningMap;
int main(){
 int rules=0,projection=0;
 for(int s=-1;s<=12;++s)for(int r=-1;r<=6;++r){
  if(Current(s)<0)assert(!Known(s,r)&&!CanPin(s,r));
  if(Known(s,r))assert(r>=0&&r<6);
  if(CanPin(s,r))assert(r==Objective(s)||r==Current(s));
  ++rules;
 }
 for(int s=0;s<12;++s){assert(Known(s,Current(s)));if(Objective(s)>=0)assert(CanPin(s,Objective(s)));}
 assert(!Known(7,5)&&!Known(6,4));assert(Known(4,3)&&Known(5,3));assert(!CanPin(7,5)&&!CanPin(6,4));
 assert(Discovered(3)==1&&Discovered(8)==31&&Discovered(11)==47);
 for(int x=-15000;x<=15000;x+=100)for(int y=-3000;y<=3000;y+=100){const auto p=Project({double(x),double(y)},{5000,0},6500,1500);assert(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1);++projection;}
 const auto p=Project({100,200},{100,200},100,100);assert(p.x==.5&&p.y==.5);
 const auto q=Project({0,100},{0,0},100,100);assert(q.x==.5&&q.y==0);
 const auto z=Project({1,1},{0,0},0,1);assert(z.x==.5&&z.y==.5);
 std::printf("PASS: %d route/region pairs; %d projection points; branch and waypoint assertions passed\n",rules,projection);
}
