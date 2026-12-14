#include "CrossingSceneRouter.h"
#include "CrossingSceneAnchor.h"
#include "CrossingNarrative.h"
#include "Engine/GameInstance.h"
#include "EngineUtils.h"
#include "Kismet/GameplayStatics.h"
#include "GameFramework/Pawn.h"
#include "GameFramework/Controller.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/Character.h"
#include "GameFramework/PlayerController.h"
#include "Camera/PlayerCameraManager.h"
void ACrossingSceneRouter::BeginPlay(){
 Super::BeginPlay();
 if(auto* GI=GetGameInstance())if(auto* N=GI->GetSubsystem<UCrossingNarrative>()){
 N->OnNodeChanged.AddDynamic(this,&ACrossingSceneRouter::NodeChanged);RouteCurrentScene();
 }
}
void ACrossingSceneRouter::EndPlay(const EEndPlayReason::Type Reason){
 if(auto* GI=GetGameInstance())if(auto* N=GI->GetSubsystem<UCrossingNarrative>())N->OnNodeChanged.RemoveDynamic(this,&ACrossingSceneRouter::NodeChanged);
 Super::EndPlay(Reason);
}
void ACrossingSceneRouter::NodeChanged(FName NodeId){RouteCurrentScene();}
bool ACrossingSceneRouter::RouteCurrentScene(){
 if(!GetWorld()||!GetGameInstance())return false;
 auto* N=GetGameInstance()->GetSubsystem<UCrossingNarrative>();
 if(!N)return false;
 const auto Node=N->GetCurrentNode();
 if(Node.Scene.IsNone())return Node.bEnding;
 ACrossingSceneAnchor* Found=nullptr;
 for(TActorIterator<ACrossingSceneAnchor> It(GetWorld());It;++It){
 if(It->SceneId!=Node.Scene)continue;
 if(Found){OnSceneUnavailable(Node.Scene);return false;}Found=*It;
 }
 if(!Found){OnSceneUnavailable(Node.Scene);return false;}
 if(bTeleportPlayer){
 auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 if(!Pawn||!Pawn->TeleportTo(Found->GetActorLocation(),Found->GetActorRotation()))return false;
 if(auto* Character=Cast<ACharacter>(Pawn)) Character->GetCharacterMovement()->StopMovementImmediately();
 if(auto* Controller=Pawn->GetController()){
  Controller->SetControlRotation(Found->GetActorRotation());
  if(auto* PC=Cast<APlayerController>(Controller))if(PC->PlayerCameraManager){
   PC->PlayerCameraManager->SetGameCameraCutThisFrame();
   PC->PlayerCameraManager->StartCameraFade(1.f,0.f,.30f,FLinearColor::Black,false,false);
  }
 }
 }
 Found->OnSceneEntered(Node.Id);return true;
}
