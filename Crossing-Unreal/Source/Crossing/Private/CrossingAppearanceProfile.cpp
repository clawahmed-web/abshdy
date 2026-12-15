#include "CrossingAppearanceProfile.h"
#include "Animation/AnimInstance.h"
#include "Animation/AnimBlueprintGeneratedClass.h"
#include "Engine/SkeletalMesh.h"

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
 if(MeshTransform.ContainsNaN()||MeshTransform.GetScale3D().GetMin()<=0.)return Fail(TEXT("Invalid mesh transform"));
 const int32 Count=Candidate->GetLODNum();
 if(MinimumLODCount<1||Count<MinimumLODCount||ForcedLOD<0||ForcedLOD>Count)return Fail(TEXT("Insufficient LODs or invalid forced LOD"));
 Mesh=Candidate;Anim=AnimationClass;return true;
}
