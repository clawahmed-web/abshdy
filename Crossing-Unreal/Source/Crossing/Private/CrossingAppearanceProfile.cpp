#include "CrossingAppearanceProfile.h"
#include "Animation/AnimInstance.h"
#include "Animation/AnimBlueprintGeneratedClass.h"
#include "Engine/SkeletalMesh.h"
#include "CrossingOpeningAnimInstance.h"
#include "CrossingOpeningClipPolicy.h"
#include "Animation/AnimSequence.h"

bool UCrossingAppearanceProfile::ResolveForRole(FName Role,USkeletalMesh*& Mesh,TSubclassOf<UAnimInstance>& Anim,FString& Error)const{
 Mesh=nullptr;Anim=nullptr;Error.Reset();
 const auto Fail=[&](const TCHAR* Reason){Error=Reason;return false;};
 if(!CharacterId.IsNone()&&CharacterId!=Role)return Fail(TEXT("Character role mismatch"));
 auto* Candidate=Body.LoadSynchronous();
 if(!Candidate||!Candidate->GetSkeleton())return Fail(TEXT("Missing skeletal mesh or skeleton"));
 auto* AnimationClass=Animation.LoadSynchronous();
 if(!Animation.IsNull()&&!AnimationClass)return Fail(TEXT("Animation class missing"));
 if(AnimationClass&&!AnimationClass->IsChildOf(UAnimInstance::StaticClass()))return Fail(TEXT("Animation class type mismatch"));
 const auto* BP=Cast<UAnimBlueprintGeneratedClass>(AnimationClass);
 if(bRequireAnimationBlueprint&&!BP)return Fail(TEXT("Skeleton-specific Animation Blueprint required"));
 if(BP&&BP->GetTargetSkeleton()!=Candidate->GetSkeleton())return Fail(TEXT("Animation Blueprint skeleton mismatch"));
 if(bRequireCompleteOpeningClips){
  if(!BP)return Fail(TEXT("Complete opening clips require a skeleton-specific Blueprint"));
  const auto* Defaults=Cast<UCrossingOpeningAnimInstance>(AnimationClass->GetDefaultObject());
  if(!Defaults)return Fail(TEXT("Opening animation parent required"));
  for(int32 I=0;I<CrossingOpeningClipPolicy::Count;++I){
   const auto* Entry=Defaults->MotionClips.Find(static_cast<ECrossingMotionState>(I));
   const auto* Clip=Entry?Entry->Get():nullptr;
   if(!IsValid(Clip)||Clip->GetSkeleton()!=Candidate->GetSkeleton()||Clip->GetPlayLength()<=0.f)
    return Fail(TEXT("Missing, empty or incompatible opening animation clip"));
  }
 }
 if(MeshTransform.ContainsNaN()||MeshTransform.GetScale3D().GetMin()<=0.)return Fail(TEXT("Invalid mesh transform"));
 const int32 Count=Candidate->GetLODNum();
 if(MinimumLODCount<1||Count<MinimumLODCount||ForcedLOD<0||ForcedLOD>Count)return Fail(TEXT("Insufficient LODs or invalid forced LOD"));
 Mesh=Candidate;Anim=AnimationClass;return true;
}
