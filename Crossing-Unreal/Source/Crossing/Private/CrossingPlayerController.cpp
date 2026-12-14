#include "CrossingPlayerController.h"
#include "CrossingNarrative.h"
#include "CrossingScenePresentation.h"
#include "EngineUtils.h"
#include "Engine/World.h"
#include "Engine/GameInstance.h"
#include "Engine/Engine.h"
#include "GameFramework/GameUserSettings.h"
#include "Components/InputComponent.h"
ACrossingPlayerController::ACrossingPlayerController(){
 bEnableClickEvents=true;
 bEnableTouchEvents=true;
 bShowMouseCursor=false;
}
void ACrossingPlayerController::SetupInputComponent(){
 Super::SetupInputComponent();
 if(InputComponent){
  InputComponent->BindAction("LargeText",IE_Pressed,this,&ACrossingPlayerController::ToggleLargeText);
  InputComponent->BindAction("WorldMap",IE_Pressed,this,&ACrossingPlayerController::ToggleWorldMap);
  InputComponent->BindAction("Journal",IE_Pressed,this,&ACrossingPlayerController::ToggleJournal);
  InputComponent->BindAction("SkipCinematic",IE_Pressed,this,&ACrossingPlayerController::SkipCinematic);
  InputComponent->BindAction("ToggleAudio",IE_Pressed,this,&ACrossingPlayerController::ToggleAudio);
  InputComponent->BindAction("PerformancePreset",IE_Pressed,this,&ACrossingPlayerController::CyclePerformancePreset);
 }
}
void ACrossingPlayerController::PlayerTick(float DeltaTime){
 Super::PlayerTick(DeltaTime);
 if(!IsLocalController()||!GetGameInstance())return;
 auto* Story=GetGameInstance()->GetSubsystem<UCrossingNarrative>();
 if(!Story)return;
 const auto Node=Story->GetCurrentNode();
 const bool bWanted=IsOverlayOpen()||(Node.Id!=TEXT("arrival")&&!Node.Id.IsNone());
 if(bWanted!=bChoiceCursor){
  bChoiceCursor=bWanted;
  bShowMouseCursor=bWanted;
  if(bWanted){
   FInputModeGameAndUI Mode;Mode.SetHideCursorDuringCapture(false);SetInputMode(Mode);
  }else{
   FInputModeGameOnly Mode;SetInputMode(Mode);
  }
 }
}
void ACrossingPlayerController::ToggleLargeText(){bLargeText=!bLargeText;}
void ACrossingPlayerController::CyclePerformancePreset(){
 if(!GEngine)return;
 auto* Settings=GEngine->GetGameUserSettings();if(!Settings)return;
 PerformancePreset=(PerformancePreset+1)%3;
 // Low, medium, high; do not change display resolution or fullscreen.
 Settings->SetOverallScalabilityLevel(PerformancePreset);
 Settings->SetFrameRateLimit(PerformancePreset==0?30.f:60.f);
 Settings->ApplyNonResolutionSettings();
 Settings->SaveSettings();
}

void ACrossingPlayerController::SkipCinematic(){
 if(GetWorld())for(TActorIterator<ACrossingScenePresentation> It(GetWorld());It;++It)if(It->IsSequencePlaying())It->SkipSequence();
}
void ACrossingPlayerController::ToggleAudio(){
 bAudioMuted=!bAudioMuted;
 if(GetWorld())for(TActorIterator<ACrossingScenePresentation> It(GetWorld());It;++It)It->SetMasterVolume(bAudioMuted?0.f:1.f);
}

void ACrossingPlayerController::ToggleWorldMap(){
 const bool bBefore=IsOverlayOpen();bWorldMapOpen=!bWorldMapOpen;if(bWorldMapOpen)bJournalOpen=false;
 if(bBefore!=IsOverlayOpen()){SetIgnoreMoveInput(IsOverlayOpen());SetIgnoreLookInput(IsOverlayOpen());}
}
void ACrossingPlayerController::ToggleJournal(){
 const bool bBefore=IsOverlayOpen();bJournalOpen=!bJournalOpen;if(bJournalOpen)bWorldMapOpen=false;
 if(bBefore!=IsOverlayOpen()){SetIgnoreMoveInput(IsOverlayOpen());SetIgnoreLookInput(IsOverlayOpen());}
}
