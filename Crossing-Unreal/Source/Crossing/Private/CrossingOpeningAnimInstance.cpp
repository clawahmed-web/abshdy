#include "CrossingOpeningAnimInstance.h"
#include "CrossingCharacter.h"
#include "CrossingNPC.h"
#include "CrossingCivilianPolicy.h"
#include "CrossingOpeningMotion.h"
#include "CrossingOpeningClipPolicy.h"
#include "CrossingOpeningPlaybackPolicy.h"
#include "CrossingOpeningPresentationPolicy.h"
#include "Animation/AnimSequence.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/SkeletalMesh.h"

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
  MotionState=CrossingOpeningPresentationPolicy::Walking(MotionState==ECrossingMotionState::Walk,GroundSpeed)?ECrossingMotionState::Walk:ECrossingMotionState::Idle;
  VerticalSpeed=0;TraversalProgress=0;bAirborne=false;bSprinting=false;RefreshMotionClip();return;
 }
 const auto* Character=Cast<ACrossingCharacter>(Owner);
 if(!IsValid(Character)){
  MotionState=ECrossingMotionState::Idle;GroundSpeed=0;VerticalSpeed=0;TraversalProgress=0;bAirborne=false;bSprinting=false;RefreshMotionClip();return;
 }
 MotionState=static_cast<ECrossingMotionState>(Character->GetCrossingMotionState());
 GroundSpeed=Character->GetGroundSpeed();
 VerticalSpeed=Character->GetVelocity().Z;
 TraversalProgress=Character->GetCrossingTraversalProgress();
 bAirborne=Character->IsInAir();
 bSprinting=Character->IsCrossingSprinting();
 RefreshMotionClip();
}

void UCrossingOpeningAnimInstance::RefreshMotionClip(){
 using namespace CrossingOpeningClipPolicy;
 static_assert(Count==static_cast<int>(ECrossingMotionState::React)+1,"Clip policy state count mismatch");
 ActiveMotionClip=nullptr;
 bLoopActiveMotionClip=false;
 bMotionClipFallback=false;
 ActiveMotionIndex=0;
 WalkPlayRate=CrossingOpeningPlaybackPolicy::Rate(1,GroundSpeed);
 RunPlayRate=CrossingOpeningPlaybackPolicy::Rate(2,GroundSpeed);
 const auto* Component=GetSkelMeshComponent();
 const auto* Mesh=Component?Component->GetSkeletalMeshAsset():nullptr;
 const auto* Skeleton=Mesh?Mesh->GetSkeleton():nullptr;
 if(!Skeleton)return;
 unsigned Mask=0;
 UAnimSequence* ValidClips[Count]={};
 for(int Index=0;Index<Count;++Index){
  const auto* Entry=MotionClips.Find(static_cast<ECrossingMotionState>(Index));
  auto* Clip=Entry?Entry->Get():nullptr;
  if(IsValid(Clip)&&Clip->GetSkeleton()==Skeleton){
   ValidClips[Index]=Clip;
   Mask|=1u<<Index;
  }
 }
 const int Requested=static_cast<int>(MotionState);
 const int Selected=Choose(Requested,Mask);
 if(Selected==Missing)return;
 ActiveMotionIndex=Selected;
 ActiveMotionClip=ValidClips[Selected];
 bLoopActiveMotionClip=Loop(Selected);
 bMotionClipFallback=Selected!=Requested;
}
