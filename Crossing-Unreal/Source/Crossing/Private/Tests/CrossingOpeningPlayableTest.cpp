#if WITH_EDITOR && WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "Tests/AutomationEditorCommon.h"
#include "FileHelpers.h"
#include "Editor.h"
#include "Engine/Engine.h"
#include "Engine/World.h"
#include "Engine/StaticMeshActor.h"
#include "EngineUtils.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "CollisionQueryParams.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformTime.h"
#include "CrossingCharacter.h"
#include "CrossingOpeningGameMode.h"
#include "CrossingOpeningHUD.h"
#include "CrossingNPC.h"

namespace {
bool HasVisibleBody(AActor* Actor){
 if(!IsValid(Actor)||Actor->IsHidden())return false;
 TArray<UStaticMeshComponent*> Parts;Actor->GetComponents(Parts);
 for(const auto* Part:Parts)if(IsValid(Part)&&Part->IsRegistered()&&Part->IsVisible()&&Part->GetStaticMesh())return true;
 TArray<USkeletalMeshComponent*> Meshes;Actor->GetComponents(Meshes);
 for(const auto* Mesh:Meshes)if(IsValid(Mesh)&&Mesh->IsRegistered()&&Mesh->IsVisible()&&Mesh->GetSkeletalMeshAsset())return true;
 return false;
}
bool HasGround(UWorld* World,ACrossingCharacter* Pawn,const FVector& Origin){
 FCollisionQueryParams Query(SCENE_QUERY_STAT(CrossingOpeningSmokeFloor),false,Pawn);
 FCollisionObjectQueryParams Objects;Objects.AddObjectTypesToQuery(ECC_WorldStatic);Objects.AddObjectTypesToQuery(ECC_WorldDynamic);
 FHitResult Hit;const FVector P=Pawn->GetActorLocation();
 if(!World->LineTraceSingleByObjectType(Hit,P+FVector(0,0,20),FVector(P.X,P.Y,Origin.Z-180),Objects,Query))return false;
 const auto* Floor=Cast<AStaticMeshActor>(Hit.GetActor());
 return IsValid(Floor)&&HasVisibleBody(Hit.GetActor())&&FMath::Abs(Hit.ImpactPoint.Z-(Origin.Z-95))<12.f;
}
bool HasNPC(UWorld* World,FName Id){
 for(TActorIterator<ACrossingNPC> It(World);It;++It)if(It->CharacterId==Id&&HasVisibleBody(*It))return true;
 return false;
}
class FOpeningSmokeCommand final:public IAutomationLatentCommand{
 FAutomationTestBase* Test;
 double Deadline=FPlatformTime::Seconds()+120.;
 double ResumeAt=0.;
 int32 Step=0;
public:
 explicit FOpeningSmokeCommand(FAutomationTestBase* InTest):Test(InTest){}
 bool Update()override{
  if(FPlatformTime::Seconds()>Deadline){Test->AddError(TEXT("Opening PIE smoke timed out"));return true;}
  if(FPlatformTime::Seconds()<ResumeAt)return false;
  UWorld* World=nullptr;
  if(GEngine)for(const auto& Context:GEngine->GetWorldContexts())if(Context.WorldType==EWorldType::PIE&&Context.World()&&Context.World()->GetAuthGameMode()){World=Context.World();break;}
  if(!World)return false;
  auto* GM=World->GetAuthGameMode<ACrossingOpeningGameMode>();
  if(!Test->TestNotNull(TEXT("Opening GameMode, not legacy market"),GM))return true;
  auto* PC=World->GetFirstPlayerController();
  auto* Pawn=PC?Cast<ACrossingCharacter>(PC->GetPawn()):nullptr;
  if(!Pawn)return false;
  using Stage=ECrossingOpeningStage;
  const auto ExpectStage=[&](Stage S){return Test->TestEqual(TEXT("Expected story stage"),static_cast<int32>(GM->GetStage()),static_cast<int32>(S));};
  const auto Start=[&](){
   if(!Test->TestTrue(TEXT("New Game succeeds"),GM->NewOpening()))return false;
   GM->SkipOpeningCinematic();return ExpectStage(Stage::Farm);
  };
  const auto Go=[&](int32 Choice,Stage Expected,bool bApproach){
   if(bApproach){
    FVector Marker;if(!Test->TestTrue(TEXT("Objective marker present"),GM->GetObjectiveMarker(Marker)))return false;
    // Test-only positioning avoids depending on physical input or walking time.
    Marker.Z=GM->GetOpeningMapOrigin().Z;
    if(!Test->TestTrue(TEXT("Reach objective for smoke"),Pawn->TeleportTo(Marker+FVector(-130,0,0),FRotator::ZeroRotator)))return false;
   }
   if(!Test->TestTrue(TEXT("Canonical story choice accepted"),GM->ChooseOpening(Choice)))return false;
   GM->SkipOpeningCinematic();return ExpectStage(Expected);
  };
  const auto Ground=[&](){return Test->TestTrue(TEXT("Visible generated floor blocks trace at expected height"),HasGround(World,Pawn,GM->GetOpeningMapOrigin()));};
  const auto Role=[&](const TCHAR* Id){return Test->TestTrue(FString::Printf(TEXT("Registered visible NPC: %s"),Id),HasNPC(World,FName(Id)));};
  const auto Save=[&](){return Test->TestEqual(TEXT("Production checkpoint write succeeded"),GM->GetOpeningSaveStatus(),FString(TEXT("Checkpoint saved")));};
  switch(Step){
  case 0:{
   Test->TestTrue(TEXT("Starts in menu"),GM->IsOpeningMenu());
   Test->TestFalse(TEXT("Isolated run begins without checkpoint"),GM->HasOpeningCheckpoint());
   Test->TestTrue(TEXT("Khaled body components registered"),HasVisibleBody(Pawn));
   Test->TestNotNull(TEXT("Follow camera"),Pawn->FindComponentByClass<UCameraComponent>());
   Test->TestNotNull(TEXT("Third person spring arm"),Pawn->FindComponentByClass<USpringArmComponent>());
   Test->TestTrue(TEXT("Opening HUD"),IsValid(Cast<ACrossingOpeningHUD>(PC->GetHUD())));
   if(!Start()||!Save()||!Ground())return true;
   break;
  }
  case 1:{
   Test->TestTrue(TEXT("Camera returned to Khaled"),PC->GetViewTarget()==Pawn);
   Test->TestFalse(TEXT("Movement unlocked"),PC->IsMoveInputIgnored());
   Test->TestFalse(TEXT("Look unlocked"),PC->IsLookInputIgnored());
   GM->ToggleOpeningMap();Test->TestTrue(TEXT("Map opened"),GM->IsOpeningMapOpen());
   Test->TestTrue(TEXT("Map locks movement"),PC->IsMoveInputIgnored());
   Test->TestFalse(TEXT("Modal prevents story choices"),GM->ChooseOpening(0));
   Test->TestTrue(TEXT("Continue from map"),GM->ContinueOpening());
   Test->TestFalse(TEXT("Restore closes map"),GM->IsOpeningMapOpen());
   Test->TestFalse(TEXT("Restore unlocks movement"),PC->IsMoveInputIgnored());
   if(!Go(0,Stage::Canal,false)||!Go(0,Stage::Desert,false)||!Ground()||!Role(TEXT("Traveller")))return true;
   break;
  }
  case 2:
   if(!Go(0,Stage::CityEntry,true)||!Role(TEXT("GuardWest"))||!Role(TEXT("GuardEast"))||!Ground())return true;
   if(!Go(0,Stage::King,true)||!Role(TEXT("King"))||!Ground()||!Save())return true;
   Test->TestFalse(TEXT("Old desert guards unloaded"),HasNPC(World,TEXT("GuardWest")));
   if(!Go(0,Stage::RoyalStatus,true)||!Save())return true;
   Test->TestTrue(TEXT("Restore court checkpoint"),GM->ContinueOpening());ExpectStage(Stage::RoyalStatus);
   if(!Start()||!Go(0,Stage::Canal,false)||!Go(0,Stage::Desert,false))return true;
   break;
  case 3:
   if(!Go(1,Stage::Arrest,true)||!Go(0,Stage::Prison,true)||!Ground()||!Role(TEXT("Yamen"))||!Save())return true;
   Test->TestFalse(TEXT("Palace NPC not in prison cell"),HasNPC(World,TEXT("King")));
   if(!Go(0,Stage::EscapePending,true)||!Save())return true;
   Test->TestTrue(TEXT("Restore prison checkpoint"),GM->ContinueOpening());ExpectStage(Stage::EscapePending);
   if(!Start()||!Go(1,Stage::HomeEnd,false)||!Ground()||!Save())return true;
   Test->TestFalse(TEXT("Prison NPC unloaded"),HasNPC(World,TEXT("Yamen")));
   Test->TestTrue(TEXT("Restore home endpoint"),GM->ContinueOpening());ExpectStage(Stage::HomeEnd);
   if(!Start()||!Go(0,Stage::Canal,false)||!Go(0,Stage::Desert,false))return true;
   break;
  case 4:
   if(!Go(0,Stage::CityEntry,true)||!Go(0,Stage::King,true)||!Go(1,Stage::Coronation,true)||!Save())return true;
   Test->TestTrue(TEXT("Restore coronation endpoint"),GM->ContinueOpening());ExpectStage(Stage::Coronation);
   if(!Start()||!Go(0,Stage::Canal,false)||!Go(0,Stage::Desert,false))return true;
   break;
  case 5:
   if(!Go(1,Stage::Arrest,true)||!Go(0,Stage::Prison,true)||!Go(1,Stage::StayPending,true)||!Save())return true;
   Test->TestTrue(TEXT("Restore stay endpoint"),GM->ContinueOpening());ExpectStage(Stage::StayPending);
   return true;
  default:return true;
  }
  ++Step;ResumeAt=FPlatformTime::Seconds()+.8;return false;
 }
};
}
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FCrossingOpeningPlayable,"Crossing.Opening.Playable",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FCrossingOpeningPlayable::RunTest(const FString& Parameters){
 (void)Parameters;
 if(!FParse::Param(FCommandLine::Get(),TEXT("CrossingOpeningAutomation"))){AddError(TEXT("Launch a fresh editor with -CrossingOpeningAutomation to protect normal saves"));return false;}
 if(!GEditor||GEditor->PlayWorld){AddError(TEXT("Requires fresh editor without an existing PIE session"));return false;}
 if(!ACrossingOpeningGameMode::ResetOpeningAutomationStorage()){AddError(TEXT("Unable to reset isolated automation saves"));return false;}
 const FString Map=FPaths::ConvertRelativePathToFull(FPaths::Combine(FPaths::ProjectContentDir(),TEXT("Generated/Maps/OpeningDemo.umap")));
 if(!IFileManager::Get().FileExists(*Map)){AddError(TEXT("OpeningDemo.umap missing; create and save the map first"));return false;}
 if(!FEditorFileUtils::LoadMap(Map,false,true)){AddError(TEXT("OpeningDemo failed to load"));return false;}
 ADD_LATENT_AUTOMATION_COMMAND(FStartPIECommand(false));
 ADD_LATENT_AUTOMATION_COMMAND(FOpeningSmokeCommand(this));
 ADD_LATENT_AUTOMATION_COMMAND(FEndPlayMapCommand());
 return true;
}
#endif
