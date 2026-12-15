#include "../Source/Crossing/Public/CrossingOpeningMotion.h"
#include <cassert>
#include <cstdio>
using namespace CrossingOpeningMotion;
int main(){
 int phases=0,poses=0,paths=0;
 for(int active=0;active<2;++active)for(int hp=0;hp<=100;hp+=25)for(int target=0;target<=100;target+=25)for(int i=0;i<=180;++i)for(int hit=0;hit<2;++hit){
  CrossingOpeningAction::Arena a;a.active=active;a.hp=hp;a.target=target;a.pulse=i/100.f;const auto p=Phase(a,hit?.2f:0.f);
  if(!active)assert(p==(hp==0||target==0?OrbPhase::Finished:OrbPhase::Idle));
  else if(hit)assert(p==OrbPhase::Recoil);else if(a.pulse<.18f)assert(p==OrbPhase::Pulse);else if(a.pulse<.55f)assert(p==OrbPhase::Charge);else if(a.pulse>1.5f)assert(p==OrbPhase::Recover);else assert(p==OrbPhase::Drift);
  assert(OrbScale(p)>=.66f&&OrbScale(p)<=1.16f);assert(DriftScale(p)>=0&&DriftScale(p)<=1);++phases;
 }
 for(int b=0;b<512;++b)for(int vz=-1;vz<=1;++vz){bool tr=b&1,cl=b&2,air=b&4,sprint=b&8;float speed=b&16?100:0,land=b&32?.2f:0,cast=b&64?.3f:0,guard=b&128?.4f:0,dodge=b&256?.5f:0;for(int react=0;react<2;++react){const auto p=Select(tr,cl,air,float(vz),speed,sprint,land,cast,guard,dodge,react?.2f:0);const auto expected=tr?(cl?Pose::Climb:Pose::Vault):dodge>0?Pose::Dodge:react?Pose::React:guard>0?Pose::Guard:cast>0?Pose::Cast:air?(vz>0?Pose::Jump:Pose::Fall):land>0?Pose::Land:speed>5?(sprint?Pose::Run:Pose::Walk):Pose::Idle;assert(p==expected);++poses;}}
 for(int c=0;c<2;++c){float previous=0;for(int i=0;i<=1000;++i){float t=i/1000.f;const auto p=Traverse(c,t,150);assert(p.horizontal>=previous-0.00001f&&p.horizontal<=1.00001f&&p.vertical>=0&&p.vertical<=150.01f);if(c&&t<=.45f)assert(p.horizontal==0);if(!c&&t<=.28f)assert(p.horizontal==0);if(!c&&t>=.72f)assert(p.horizontal>=.99999f);previous=p.horizontal;++paths;}}
 assert(Traverse(true,1,150).vertical==150);assert(Traverse(false,1,150).vertical==0);assert(Decay(.2f,.3f)==0&&Decay(.4f,-1)==.4f);
 std::printf("PASS: %d orb phases, %d motion selections, %d traversal samples\n",phases,poses,paths);
}
