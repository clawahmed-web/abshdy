#include "CrossingOpeningAnimInstance.h"
#include "CrossingCharacter.h"
#include "CrossingNPC.h"
#include "CrossingCivilianPolicy.h"
#include "CrossingOpeningMotion.h"

static_assert(static_cast<int>(ECrossingMotionState::React)==static_cast<int>(CrossingOpeningMotion::Pose::React),"Motion IDs must agree");
void UCrossingOpeningAnimInstance::NativeUpdateAnimation(float DeltaSeconds){
 Super::NativeUpdateAnimation(DeltaSeconds);
 static_assert(static_cast<int>(ECrossingCivilianState::Wait)==static_cast<int>(CrossingCivilianPolicy::State::Wait),"Civilian motion IDs must agree");
 const auto* Owner=TryGetPawnOwner();
 bCivilian=false;bUsingNavPath=false;CivilianState=ECrossingCivilianState::Rest;
 if(const auto* NPC=Cast<ACrossingNPC>(Owner)){
  bCivilian=true;bUsingNavPath=NPC->IsUsingOpeningNavPath();
  CivilianState=static_cast<ECrossingCivilianState>(NPC->GetCivilianState());
  GroundSpeed=NPC->GetPatrolSpeed();
  MotionState=GroundSpeed>5.f?ECrossingMotionState::Walk:ECrossingMotionState::Idle;
  VerticalSpeed=0;TraversalProgress=0;bAirborne=false;bSprinting=false;return;
 }
 const auto* Character=Cast<ACrossingCharacter>(Owner);
 if(!IsValid(Character)){
  MotionState=ECrossingMotionState::Idle;GroundSpeed=0;VerticalSpeed=0;TraversalProgress=0;bAirborne=false;bSprinting=false;return;
 }
 MotionState=static_cast<ECrossingMotionState>(Character->GetCrossingMotionState());
 GroundSpeed=Character->GetGroundSpeed();
 VerticalSpeed=Character->GetVelocity().Z;
 TraversalProgress=Character->GetCrossingTraversalProgress();
 bAirborne=Character->IsInAir();
 bSprinting=Character->IsCrossingSprinting();
}
