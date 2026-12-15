#include "CoreMinimal.h"
#if WITH_EDITOR && WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "Tests/AutomationEditorCommon.h"
#include "Editor.h"
#include "FileHelpers.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "HAL/PlatformTime.h"
#include "Engine/World.h"
#include "Engine/Engine.h"
#include "CollisionQueryParams.h"
#include "GameFramework/SpringArmComponent.h"
#include "HAL/FileManager.h"
#include "EngineUtils.h"
#include "Engine/StaticMeshActor.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/CapsuleComponent.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "CrossingOpeningGameMode.h"
#include "CrossingOpeningHUD.h"
#include "CrossingCharacter.h"
#include "CrossingNPC.h"

namespace {
bool HasVisibleMesh(AActor* Actor){
 if(!IsValid(Actor)||Actor->IsHidden())return false;
 TArray<UStaticMeshComponent*> Static;Actor->GetComponents(Static);
 for(const auto* Mesh:Static)if(IsValid(Mesh)&&Mesh->IsRegistered()&&Mesh->IsVisible()&&Mesh->GetStaticMesh())return true;
 TArray<USkeletalMeshComponent*> Skeletal;Actor->GetComponents(Skeletal);
 for(const auto* Mesh:Skeletal)if(IsValid(Mesh)&&Mesh->IsRegistered()&&Mesh->IsVisible()&&Mesh->GetSkeletalMeshAsset())return true;
 return false;
}
bool VisibleNPC(UWorld* World,FName Id){
 for(TActorIterator<ACrossingNPC> It(World);It;++It)
  if(IsValid(*It)&&!It->IsActorBeingDestroyed()&&It->CharacterId==Id&&HasVisibleMesh(*It))return true;
 return false;
}
bool HasTaggedActor(UWorld* World,FName Tag){
 for(TActorIterator<AActor> It(World);It;++It)
  if(IsValid(*It)&&!It->IsActorBeingDestroyed()&&It->ActorHasTag(Tag))return true;
 return false;
}
class FCrossingOpeningRouteCommand final:public IAutomationLatentCommand{
 FAutomationTestBase* Test;
 double Started=0.0;
public:
 explicit FCrossingOpeningRouteCommand(FAutomationTestBase* InTest):Test(InTest){}
 bool Update()override{
  if(Started==0.0)Started=FPlatformTime::Seconds();
  UWorld* World=nullptr;
  if(GEngine)for(const auto& Context:GEngine->GetWorldContexts())if(Context.WorldType==EWorldType::PIE&&Context.World()&&Context.World()->GetAuthGameMode()){World=Context.World();break;}
  auto* PC=World?World->GetFirstPlayerController():nullptr;
  auto* GM=World?World->GetAuthGameMode<ACrossingOpeningGameMode>():nullptr;
  auto* Khaled=PC?Cast<ACrossingCharacter>(PC->GetPawn()):nullptr;
  if(!World||!World->HasBegunPlay()||!GM||!Khaled){
   if(FPlatformTime::Seconds()-Started<30.0)return false;
   Test->AddError(TEXT("OpeningDemo did not produce its authoritative GameMode and possessed Khaled within 30 seconds."));return true;
  }
  if(!Test->TestTrue(TEXT("PIE opened OpeningDemo"),World->GetMapName().EndsWith(TEXT("OpeningDemo"))))return true;
  Test->TestTrue(TEXT("Khaled mesh or proxy registered and visible"),HasVisibleMesh(Khaled));
  Test->TestTrue(TEXT("Third person camera exists"),IsValid(Khaled->CameraBoom)&&IsValid(Khaled->FollowCamera)&&Khaled->FollowCamera->IsActive());
  Test->TestTrue(TEXT("Opening HUD class"),IsValid(Cast<ACrossingOpeningHUD>(PC->GetHUD())));
  Test->TestTrue(TEXT("Khaled capsule blocks world geometry"),Khaled->GetCapsuleComponent()->GetCollisionResponseToChannel(ECC_WorldStatic)==ECR_Block);
  const auto Floor=[&](const TCHAR* Label){
   FHitResult Hit;FCollisionQueryParams Query(SCENE_QUERY_STAT(CrossingAcceptanceGround),false,Khaled);
   const FVector P=Khaled->GetActorLocation();
   const bool bHit=World->LineTraceSingleByChannel(Hit,P+FVector(0,0,15),P-FVector(0,0,220),ECC_Pawn,Query);
   return Test->TestTrue(Label,bHit&&Hit.bBlockingHit&&IsValid(Cast<AStaticMeshActor>(Hit.GetActor()))&&Hit.ImpactNormal.Z>.7f);
  };
  const auto Reset=[&](){
   if(!Test->TestTrue(TEXT("NewOpening builds and starts"),GM->NewOpening()))return false;
   GM->SkipOpeningCinematic();
   return Test->TestTrue(TEXT("Farm stage and input released"),GM->GetStage()==ECrossingOpeningStage::Farm&&!GM->IsOpeningMenu()&&!GM->IsOpeningCinematic()&&!PC->IsMoveInputIgnored()&&!PC->IsLookInputIgnored())&&Floor(TEXT("Farm ground blocks Pawn"));
  };
  const auto MoveNear=[&](){
   FVector Marker;
   if(!GM->GetObjectiveMarker(Marker))return Test->TestTrue(TEXT("Objective marker exists"),false);
   const FVector Origin=GM->GetOpeningMapOrigin();
   const FVector P(Marker.X-145.f,Marker.Y,Origin.Z+10.f);
   if(!Test->TestTrue(TEXT("Test pawn can reach objective vicinity"),Khaled->TeleportTo(P,FRotator::ZeroRotator)))return false;
   return Test->TestTrue(TEXT("Objective proximity gate opens"),GM->CanChooseOpening());
  };
  const auto Choose=[&](int32 Index,ECrossingOpeningStage Expected,const TCHAR* Label){
   if(!Test->TestTrue(Label,GM->ChooseOpening(Index)))return false;
   GM->SkipOpeningCinematic();
   return Test->TestTrue(TEXT("Expected stage"),GM->GetStage()==Expected)&&Floor(TEXT("Destination ground blocks Pawn"));
  };
  const auto Desert=[&](){
   return Choose(0,ECrossingOpeningStage::Canal,TEXT("Farm to canal"))&&Choose(0,ECrossingOpeningStage::Desert,TEXT("Canal to desert"));
  };
  if(!Reset())return true;
  Test->TestTrue(TEXT("Farm puzzle door generated"),HasTaggedActor(World,TEXT("OpeningEnvironment3")));
  FVector Marker;Test->TestTrue(TEXT("Canal objective exists"),GM->GetObjectiveMarker(Marker));
  GM->ToggleOpeningMap();
  Test->TestTrue(TEXT("Map locks movement and choices"),GM->IsOpeningMapOpen()&&PC->IsMoveInputIgnored()&&!GM->CanChooseOpening());
  GM->ToggleOpeningMap();
  Test->TestTrue(TEXT("Map releases input"),!GM->IsOpeningMapOpen()&&!PC->IsMoveInputIgnored());
  GM->ToggleOpeningInventory();
  Test->TestTrue(TEXT("Inventory opened"),GM->IsOpeningInventoryOpen());
  Test->TestTrue(TEXT("Water consumed and saved"),GM->UseOpeningItem(0));
  Test->TestFalse(TEXT("Water cannot be consumed twice"),GM->UseOpeningItem(0));
  GM->ToggleOpeningInventory();
  if(!Desert())return true;
  Test->TestTrue(TEXT("Traveller visible"),VisibleNPC(World,TEXT("Traveller")));
  Test->TestFalse(TEXT("Farm geometry unloaded"),HasTaggedActor(World,TEXT("OpeningEnvironment3")));
  Test->TestTrue(TEXT("Checkpoint exists after crossing"),GM->HasOpeningCheckpoint());
  GM->ToggleOpeningSettings();
  Test->TestTrue(TEXT("Settings opened"),GM->IsOpeningSettingsOpen());
  if(!Test->TestTrue(TEXT("Continue restores live desert checkpoint"),GM->ContinueOpening()))return true;
  Test->TestTrue(TEXT("Continue restores stage and releases modal locks"),GM->GetStage()==ECrossingOpeningStage::Desert&&!GM->IsOpeningSettingsOpen()&&!PC->IsMoveInputIgnored()&&!PC->IsLookInputIgnored());
  Test->TestTrue(TEXT("Consumed water persists"),GM->GetOpeningItemText(0).Contains(TEXT("Used")));
  if(!MoveNear()||!Choose(0,ECrossingOpeningStage::CityEntry,TEXT("City route")))return true;
  Test->TestTrue(TEXT("City guards visible"),VisibleNPC(World,TEXT("GuardWest"))&&VisibleNPC(World,TEXT("GuardEast")));
  if(!MoveNear()||!Choose(0,ECrossingOpeningStage::King,TEXT("City to court")))return true;
  Test->TestTrue(TEXT("King visible"),VisibleNPC(World,TEXT("King")));
  Test->TestFalse(TEXT("Desert guards unloaded in court"),VisibleNPC(World,TEXT("GuardWest")));
  if(!MoveNear()||!Choose(1,ECrossingOpeningStage::Coronation,TEXT("Coronation endpoint")))return true;
  Test->TestTrue(TEXT("Coronation checkpoint restores"),GM->ContinueOpening());
  Test->TestTrue(TEXT("Restored coronation stage"),GM->GetStage()==ECrossingOpeningStage::Coronation);
  if(!Reset()||!Desert()||!MoveNear()||!Choose(1,ECrossingOpeningStage::Arrest,TEXT("Arrest route"))||!MoveNear()||!Choose(0,ECrossingOpeningStage::Prison,TEXT("Prison cell")))return true;
  Test->TestTrue(TEXT("Yamen visible"),VisibleNPC(World,TEXT("Yamen")));
  Test->TestFalse(TEXT("King unloaded in prison"),VisibleNPC(World,TEXT("King")));
  if(!MoveNear()||!Choose(1,ECrossingOpeningStage::StayPending,TEXT("Prison endpoint")))return true;
  if(!Test->TestTrue(TEXT("Continue restores prison endpoint"),GM->ContinueOpening()))return true;
  Test->TestTrue(TEXT("Correct restored endpoint and Yamen cell"),GM->GetStage()==ECrossingOpeningStage::StayPending&&VisibleNPC(World,TEXT("Yamen")));
  if(!Reset())return true;
  Test->TestTrue(TEXT("New Game resets water"),GM->GetOpeningItemText(0).Contains(TEXT("Owned")));
  Choose(1,ECrossingOpeningStage::HomeEnd,TEXT("Return home endpoint"));
  return true;
 }
};
}
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FCrossingOpeningAcceptanceRoutes,"Crossing.Opening.AcceptanceRoutes",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FCrossingOpeningAcceptanceRoutes::RunTest(const FString& Parameters){
 (void)Parameters;
 if(!FParse::Param(FCommandLine::Get(),TEXT("CrossingOpeningAutomation"))){AddError(TEXT("Launch editor with -CrossingOpeningAutomation to isolate player saves and preferences."));return false;}
 if(!GEditor||GEditor->IsPlayingSessionInEditor()){AddError(TEXT("Run in a fresh editor process, without an existing PIE session."));return false;}
 if(!ACrossingOpeningGameMode::ResetOpeningAutomationStorage()){AddError(TEXT("Unable to reset isolated automation saves"));return false;}
 const FString File=FPaths::Combine(FPaths::ProjectContentDir(),TEXT("Generated/Maps/OpeningDemo.umap"));
 if(!IFileManager::Get().FileExists(*File)){AddError(TEXT("OpeningDemo.umap is missing. Generate the map before testing."));return false;}
 if(!FEditorFileUtils::LoadMap(File,false,false)){AddError(TEXT("Unable to load OpeningDemo"));return false;}
 ADD_LATENT_AUTOMATION_COMMAND(FStartPIECommand(false));
 ADD_LATENT_AUTOMATION_COMMAND(FCrossingOpeningRouteCommand(this));
 ADD_LATENT_AUTOMATION_COMMAND(FEndPlayMapCommand());
 return true;
}
#endif
