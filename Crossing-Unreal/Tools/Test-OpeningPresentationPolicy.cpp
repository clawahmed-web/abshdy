#include "CrossingOpeningPresentationPolicy.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <limits>
int main(){
 using namespace CrossingOpeningPresentationPolicy;
 unsigned n=0;
 for(int d=-1;d<=500;++d){
  const double sq=d<0?-1.:Square(d);
  assert(Nearby(false,sq)==(d>=0&&d<=240));
  assert(Nearby(true,sq)==(d>=0&&d<=320));n+=2;
 }
 for(int a=0;a<=100;++a)for(int b=0;b<=100;++b)for(int z=-120;z<=120;z+=20){
  assert(AvoidNeighbour(Square(a),Square(b),z)==(std::abs(z)<=100&&b<55&&b<a));++n;
 }
 for(int s=-10;s<=100;++s){assert(Walking(false,float(s))==(s>=7));assert(Walking(true,float(s))==(s>=3));n+=2;}
 for(int d=0;d<=100;++d)for(int w=0;w<=100;++w){
  auto outside=Light(false,d/100.f,w/100.f),inside=Light(true,d/100.f,w/100.f);
  assert(outside.sun>=0&&outside.sun<=3.001f&&outside.sky>=0&&outside.sky<=.601f);
  assert(inside.sun>=.08f&&inside.sun<=.201f&&inside.sky>=.22f&&inside.sky<=.341f);n+=2;
 }
 const auto invalid=Light(false,std::numeric_limits<float>::quiet_NaN(),2.f);
 assert(std::isfinite(invalid.sun)&&std::isfinite(invalid.sky));++n;
 std::cout<<n<<" presentation policy checks passed\n";
}
