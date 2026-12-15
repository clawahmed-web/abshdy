#include "../Source/Crossing/Public/CrossingOpeningClock.h"
#include <cassert>
#include <cmath>
#include <cstdio>
#include <limits>
using namespace CrossingOpeningClock;
int main(){
 int checked=0;
 for(int m=StartMinute;m<StartMinute+1440*30;++m){
  assert(Valid(m));
  assert(MinuteOfDay(m)>=0&&MinuteOfDay(m)<1440);
  assert(Day(m)*1440-1440+MinuteOfDay(m)==m);
  assert(Daylight(m)>=0.0&&Daylight(m)<=1.0);
  assert(Daylight(m)==Daylight(m+1440));
  assert(Night(m)==Night(m+1440));
  assert(Advance(m,120.0)==m+1440);
  ++checked;
 }
 assert(!Valid(StartMinute-1));assert(!Valid(MaxMinute+1));
 assert(Advance(MaxMinute-1,120.0)==MaxMinute);
 assert(Advance(StartMinute,-1.0)==StartMinute);
 assert(Advance(StartMinute,std::numeric_limits<double>::quiet_NaN())==StartMinute);
 assert(Night(359)&&!Night(360));assert(!Night(1079)&&Night(1080));
 assert(Daylight(300)==0&&Daylight(360)==0.5&&Daylight(420)==1);
 assert(Daylight(1020)==1&&Daylight(1080)==0.5&&Daylight(1140)==0);
 assert(Day(1439)==1&&Day(1440)==2);
 double clock=StartMinute;for(int i=0;i<7200;++i)clock=Advance(clock,1.0/60.0);
 assert(std::abs(clock-(StartMinute+1440))<0.00001);
 std::printf("PASS: %d minute cases and 11 targeted assertions\n",checked);
}
