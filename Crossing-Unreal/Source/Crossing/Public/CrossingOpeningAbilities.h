#pragma once
namespace CrossingOpeningAbilities {
constexpr bool Unlocked(int s){return s==2||(s>=4&&s<=11);}
constexpr unsigned ChallengeBit(int s){return s==2?1u:s==4?2u:s==6?4u:s==7?8u:0u;}
constexpr unsigned Allowed(int s){return s==2||s==5?1u:s==4?3u:s==6||s==10||s==11?5u:s==7||s==8||s==9?11u:0u;}
constexpr bool Valid(int s,unsigned mask,int energy){return s>=0&&s<=11&&(mask&~Allowed(s))==0&&energy>=0&&energy<=100;}
constexpr int Rank(unsigned mask){return 1+((mask&1u)!=0)+((mask&2u)!=0)+((mask&4u)!=0)+((mask&8u)!=0);}
constexpr int Cost(unsigned mask){return Rank(mask)>=3?20:Rank(mask)==2?25:30;}
constexpr float Duration(unsigned mask){return 8.f+2.f*(Rank(mask)-1);}
constexpr bool CanActivate(int s,unsigned mask,int energy,bool active){return Unlocked(s)&&Valid(s,mask,energy)&&!active&&energy>=Cost(mask);}
constexpr bool CanStart(int s,unsigned mask,double distance){return ChallengeBit(s)!=0&&(mask&ChallengeBit(s))==0&&distance>260.0&&distance<=1400.0;}
enum class Result { Running, Success, Failed };
constexpr Result Check(float remaining,double distance){return remaining<=0.f?Result::Failed:distance<=260.0?Result::Success:Result::Running;}
constexpr unsigned Complete(int s,unsigned mask){return mask|(ChallengeBit(s)&Allowed(s));}
constexpr bool GuardRecognition(int s,unsigned mask,bool active){return s==4&&((mask&2u)!=0||active);}
constexpr int Recover(int energy,int points){return energy>=100||points>=100-energy?100:energy+(points>0?points:0);}
}
