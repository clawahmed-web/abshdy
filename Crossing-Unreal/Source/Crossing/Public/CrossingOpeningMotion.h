#pragma once
#include "CrossingOpeningAction.h"
namespace CrossingOpeningMotion {
// Abstract fantasy-orb encounter phases. No humanoid combat behavior.
enum class OrbPhase { Idle, Drift, Charge, Pulse, Recover, Recoil, Finished };
constexpr OrbPhase Phase(const CrossingOpeningAction::Arena& a,float recoil){
 if(!a.active)return a.hp<=0||a.target<=0?OrbPhase::Finished:OrbPhase::Idle;
 if(recoil>0)return OrbPhase::Recoil;
 if(a.pulse<.18f)return OrbPhase::Pulse;
 if(a.pulse<.55f)return OrbPhase::Charge;
 if(a.pulse>1.5f)return OrbPhase::Recover;
 return OrbPhase::Drift;
}
constexpr float DriftScale(OrbPhase p){return p==OrbPhase::Drift?1.f:p==OrbPhase::Recover?.45f:p==OrbPhase::Recoil?.2f:0.f;}
constexpr float OrbScale(OrbPhase p){return p==OrbPhase::Pulse?1.16f:p==OrbPhase::Charge?1.08f:p==OrbPhase::Recoil?.66f:.85f;}
constexpr float Decay(float remaining,float dt){return CrossingOpeningAction::Clamp(remaining-(dt>0?dt:0),0,1);}
// Stable numeric IDs also used by the native AnimInstance / Blueprint parent.
enum class Pose { Idle, Walk, Run, Jump, Fall, Land, Climb, Vault, Cast, Guard, Dodge, React };
constexpr Pose Select(bool traversing,bool climb,bool airborne,float vertical,float speed,bool sprint,float landing,float cast,float guard,float dodge,float react){
 if(traversing)return climb?Pose::Climb:Pose::Vault;
 if(dodge>0)return Pose::Dodge;
 if(react>0)return Pose::React;
 if(guard>0)return Pose::Guard;
 if(cast>0)return Pose::Cast;
 if(airborne)return vertical>0?Pose::Jump:Pose::Fall;
 if(landing>0)return Pose::Land;
 if(speed>5)return sprint?Pose::Run:Pose::Walk;
 return Pose::Idle;
}
// Lift before moving horizontally and descend only once clear of the authored obstacle.
constexpr CrossingOpeningAction::Path Traverse(bool climb,float t,float rise){
 using CrossingOpeningAction::Ease;
 if(climb)return {Ease((t-.45f)/.55f),rise*Ease(t/.45f)};
 const float up=Ease(t/.28f),down=Ease((1.f-t)/.28f);
 return {Ease((t-.28f)/.44f),rise*(up<down?up:down)};
}
}
