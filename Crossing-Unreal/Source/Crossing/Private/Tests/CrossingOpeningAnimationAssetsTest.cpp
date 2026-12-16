#if WITH_EDITOR && WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "CrossingAppearanceProfile.h"
#include "CrossingOpeningAnimInstance.h"
#include "CrossingOpeningClipPolicy.h"
#include "Animation/AnimSequence.h"
#include "Engine/SkeletalMesh.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FCrossingOpeningAnimationAssets,"Crossing.Assets.OpeningAnimations",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FCrossingOpeningAnimationAssets::RunTest(const FString& Parameters){
 (void)Parameters;
 const TCHAR* Roles[]={TEXT("Khaled"),TEXT("Traveller"),TEXT("GuardWest"),TEXT("GuardEast"),TEXT("King"),TEXT("Yamen")};
 int32 ValidRoles=0;
 int32 ValidClips=0;
 for(const TCHAR* Role:Roles){
  const FString Name=FString(TEXT("DA_"))+Role+TEXT("_Candidate");
  const FString Path=FString(TEXT("/Game/Generated/OpeningArt/Characters/"))+Role+TEXT("/AnimationBlueprints/")+Name+TEXT(".")+Name;
  auto* Profile=LoadObject<UCrossingAppearanceProfile>(nullptr,*Path);
  if(!TestNotNull(FString::Printf(TEXT("Staged profile %s"),Role),Profile))continue;
  USkeletalMesh* Body=nullptr;TSubclassOf<UAnimInstance> Animation;FString Error;
  if(!TestTrue(FString::Printf(TEXT("Resolve %s"),Role),Profile->ResolveForRole(FName(Role),Body,Animation,Error))){
   AddError(Error);continue;
  }
  if(!TestTrue(TEXT("Complete opening clips gate enabled"),Profile->bRequireCompleteOpeningClips))continue;
  if(!TestTrue(TEXT("Three LODs and animation class"),Body&&Body->GetLODNum()>=3&&Animation.Get()))continue;
  const auto* Defaults=Cast<UCrossingOpeningAnimInstance>(Animation.Get()->GetDefaultObject());
  if(!TestNotNull(TEXT("Opening animation defaults"),Defaults))continue;
  ++ValidRoles;
  for(int32 I=0;I<CrossingOpeningClipPolicy::Count;++I){
   const auto* Entry=Defaults->MotionClips.Find(static_cast<ECrossingMotionState>(I));
   const auto* Clip=Entry?Entry->Get():nullptr;
   if(TestTrue(FString::Printf(TEXT("%s clip %d"),Role,I),IsValid(Clip)&&Clip->GetSkeleton()==Body->GetSkeleton()&&Clip->GetPlayLength()>0.f))++ValidClips;
  }
  USkeletalMesh* WrongMesh=nullptr;TSubclassOf<UAnimInstance> WrongAnim;FString WrongError;
  TestFalse(TEXT("Reject another role"),Profile->ResolveForRole(FName(TEXT("WrongOpeningRole")),WrongMesh,WrongAnim,WrongError));
 }
 TestEqual(TEXT("All six valid role profiles"),ValidRoles,6);
 TestEqual(TEXT("All 72 valid animation sequences"),ValidClips,72);
 return true;
}
#endif
