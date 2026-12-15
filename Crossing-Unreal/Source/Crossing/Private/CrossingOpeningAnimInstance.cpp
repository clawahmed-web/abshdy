#include "CrossingOpeningAnimInstance.h"
#include "CrossingCharacter.h"
#include "CrossingOpeningMotion.h"

static_assert(static_cast<int>(ECrossingMotionState::React)==static_cast<int>(CrossingOpeningMotion::Pose::React),"Motion IDs must agree");
void UCrossingOpeningAnimInstance::NativeUpdateAnimation(float DeltaSeconds){
 Super::NativeUpdateAnimation(DeltaSeconds);
 const auto* Character=Cast<ACrossingCharacter>(TryGetPawnOwner());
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
