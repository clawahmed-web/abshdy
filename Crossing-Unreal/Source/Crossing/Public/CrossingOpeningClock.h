#pragma once
namespace CrossingOpeningClock {
constexpr int StartMinute=480;
constexpr int MaxMinute=100000000;
constexpr double MinutesPerSecond=12.0;
constexpr bool Valid(int minute){return minute>=StartMinute&&minute<=MaxMinute;}
constexpr int MinuteOfDay(int minute){return minute%1440;}
constexpr int Day(int minute){return minute/1440+1;}
constexpr bool Night(int minute){return MinuteOfDay(minute)<360||MinuteOfDay(minute)>=1080;}
constexpr double Daylight(int minute){
 const int m=MinuteOfDay(minute);
 return m<300||m>=1140?0.0:m<420?(m-300)/120.0:m<1020?1.0:(1140-m)/120.0;
}
constexpr double Advance(double current,double delta){
 if(!(delta>0.0)||current>=MaxMinute)return current;
 const double next=current+delta*MinutesPerSecond;
 return next>MaxMinute?MaxMinute:next;
}
}
