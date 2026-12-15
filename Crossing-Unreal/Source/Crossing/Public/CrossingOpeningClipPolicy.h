#pragma once
namespace CrossingOpeningClipPolicy {
constexpr int Count=12;
constexpr int Missing=-1;
constexpr bool Has(unsigned Mask,int State){return State>=0&&State<Count&&(Mask&(1u<<State))!=0;}
constexpr int Choose(int State,unsigned Mask){
 if(State<0||State>=Count)return Missing;
 if(Has(Mask,State))return State;
 if(State==2&&Has(Mask,1))return 1;
 return Has(Mask,0)?0:Missing;
}
constexpr bool Loop(int State){return State==0||State==1||State==2||State==4||State==9;}
}
